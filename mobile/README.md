# mobile/ — TRACCIA (Expo + React Native + TypeScript)

Client **nativo** dell’app. Non è un WebView: è React Native con Expo.
Il client web resta in [`../fe`](../fe). L’API resta in [`../be`](../be).

---

## Perché esiste questa cartella (e non sta dentro `fe/`)

| | `fe/` (web) | `mobile/` (questo) |
| --- | --- | --- |
| UI | DOM + CSS | `View` / `Text` + `StyleSheet` |
| Bundler | Vite | Metro (Expo) |
| Navigazione | wouter | Expo Router (file in `app/`) |
| Sessione lunga | cookie httpOnly | SecureStore + body refresh |
| Shell | browser | iOS / Android nativi |

Mischiare RN dentro `fe/` mescolerebbe due toolchain. Per questo è una sibling folder.

---

## Glossario web → React Native

| Concetto web (`fe/`) | Equivalente qui |
| --- | --- |
| `<div>` | `<View>` |
| `<span>` / `<p>` | `<Text>` (il testo **deve** stare in `Text`) |
| `<input>` | `<TextInput>` |
| `<button>` / click | `<Pressable>` + `onPress` |
| CSS / `style.css` | `StyleSheet.create({ ... })` |
| `className` | `style={styles.foo}` |
| Vite `import.meta.env.VITE_*` | `process.env.EXPO_PUBLIC_*` |
| Proxy `/api` in dev | URL assoluto hardcoded (Railway prod) |

| `localStorage` / cookie | `expo-secure-store` (refresh) + memoria (access JWT) |
| Capacitor plugins | Moduli Expo (`expo-notifications`, `expo-haptics`, …) |

React (hooks, componenti funzione, stato) è lo stesso. Cambia il “DOM”. Stessa regola di `fe/`: niente `useCallback` / `useMemo` di default.

---

## Come avviare

Prerequisiti: **Node ≥ 22**. L’app mobile punta **sempre** all’API di produzione (Railway); non serve il backend locale.

```bash
cd mobile
npm start              # Expo Dev Tools
```

Poi:
- **iOS Simulator**: premi `i` (macOS + Xcode)
- **Android Emulator**: premi `a`
- **Device fisico**: Expo Go (stesso account Expo) oppure APK da EAS `preview`

Typecheck:

```bash
cd mobile && npm run typecheck
```

---

## Mappa cartelle

```
mobile/
├── app/                 # Expo Router — ogni file = una route
│   ├── index.tsx        # redirect login ↔ app
│   ├── (auth)/          # login, register (gruppo senza tab)
│   ├── (app)/           # tab: Oggi, Programmi, Progressi, Account
│   └── session/[id].tsx # sessione attiva / recap
├── src/
│   ├── api/             # client HTTP + Zod (portati da fe, adattati al mobile)
│   ├── auth/            # AuthProvider + SecureStore
│   ├── features/        # logica per feature (es. rest timer)
│   ├── components/      # UI primitives RN
│   └── theme/           # colori / spacing
├── app.json             # config Expo (nome, bundle id, plugin)
├── .env.example         # nota: API base hardcoded in src/api/config.ts
└── README.md            # questo file
```

**`app/` vs `src/`:** le route vivono in `app/` (convenzione Expo Router). La logica riusabile sta in `src/`.

---

## Auth: perché è diversa dal web

Sul web il refresh token è un **cookie httpOnly**: il browser lo manda da solo.

Su React Native **non c’è** quel cookie jar. Quindi:

1. Il mobile manda l’header `X-Client: mobile`
2. Il backend, oltre al cookie (per il web), mette `refreshToken` nel JSON
3. L’app salva il refresh in **SecureStore** (Keychain / Keystore)
4. Al boot: legge SecureStore → `POST /auth/refresh` con body `{ refreshToken }` → nuovo access token in memoria

Senza questo pezzo, chiudendo l’app perderesti la sessione.

---

## Prova offline

Con l'APK `preview` (EAS, punta a Railway) e un **atleta di prova** con una scheda assegnata dal coach (almeno 2 esercizi, recupero > 0). "Offline" = modalità aereo. Dopo ogni scenario controlla nel pannello coach la sessione dell'atleta.

| # | Passi | Atteso |
| --- | --- | --- |
| 1 | Avvia la sessione online. Modalità aereo. Logga 3 serie (una sul secondo esercizio). Chiudi l'app dalle recenti. Riaprila offline | La sessione si apre con le 3 serie |
| 2 | Sempre offline: modifica una serie, annullane un'altra, premi TERMINA | Schermata "Workout concluso"; dopo pochi secondi "Lo salviamo appena torna la rete". Home: "1 allenamento in attesa di sincronizzazione" |
| 3 | Togli la modalità aereo, riporta l'app in primo piano | Entro un minuto la riga sparisce; il coach vede la sessione completata con le 2 serie rimaste e gli orari giusti |
| 4 | Chiudi l'app. Modalità aereo. Riaprila | Si apre su Home con il tuo utente, **non** su "Errore di rete verso l'API / Riprova". Togli la modalità aereo: le schermate caricano |
| 5 | Offline, logga una serie con recupero. Dalla notifica premi "Salta" | Si apre la sessione, recupero annullato |
| 6 | Avvia una sessione, vai offline, aspetta **più di 15 minuti** (scade il token), logga e TERMINA, poi rete | La sessione arriva al coach, nessun logout |
| 7 | Offline con serie e TERMINA; prima di tornare online abbandona la stessa sessione da un altro dispositivo/web. Poi rete | Foglio "Allenamento non salvato" con il numero di serie; "Ho capito" lo chiude |
| 8 | Avvia una sessione, logga una serie, torna in Home | "Hai un allenamento in corso" + "Riprendi" riapre la sessione con la serie |

Se qualcosa non torna: screenshot + ora + passo, e da USB `adb logcat -d | grep -iE "ReactNativeJS|FATAL"`.

## Cosa abbiamo fatto / Perché

### 2026-10-16 — Allenamento offline

- **Cosa:** durante la sessione le serie stanno nel diario sul telefono (`src/features/sessions/offlineSessionLog.ts`, file `Documents/session/<userId>/offline-log.json`), scritto a ogni azione. TERMINA mette in coda la chiusura e manda tutto in un `PATCH` quando c'è rete (`offlineSessionStore.ts`, `offlineSessionSync.ts`). La schermata si apre da `bundle.json` anche senza rete; l'app parte offline con l'utente salvato; Home mostra "Riprendi", l'attesa di sincronizzazione o il conflitto.
- **Perché:** in palestra la rete manca spesso; prima una serie offline dava errore e si perdeva chiudendo l'app. Una sola richiesta a fine allenamento è più semplice di una coda per serie e il server la accetta anche ripetuta. Dettaglio e alternative scartate in `WORKBOOK.md` (decisione 2026-10-16).

### 2026-08-25 — Card esercizio con movimento

- **Cosa:** in dettaglio scheda la lista esercizi è una card con flip 0/1 sopra, nome IT e inglese sotto. In sessione il movimento sta sopra il log, non più come thumb a lato.
- **Perché:** stesso linguaggio del builder web; l’atleta vede il gesto quando apre la scheda e quando allena.

- **Cosa:** la tab Progressi usa intervalli 4/12/52 settimane, KPI sessioni/PR/serie, grafici SVG, progressioni esercizi e storico paginato. La WeekStrip avvia la sessione sul giorno selezionato senza legame a slot pianificati.
- **Perché:** concentrare l’analisi nella sezione dedicata senza appesantire la Home; le metriche restano orientate all’attività reale, non all’aderenza al calendario coach.

### 2026-08-02 — API sempre in produzione

- **Cosa:** `API_BASE` hardcoded su Railway; niente override via `.env` / `EXPO_PUBLIC_API_URL`.
- **Perché:** su device/Expo Go `127.0.0.1` punta al telefono e fallisce il login; allineiamo iOS, Android e build EAS sulla stessa API.

### 2026-07-31 — Sessione Focus mode

- **Cosa:** un esercizio alla volta (pager Prec/Succ), kg/reps stepper sempre visibili, chip serie, timer recupero sotto il focus, header con progresso e durata.
- **Perché:** la lista piatta nascondeva i kg dietro un toggle e rendeva la sessione poco moderna.

### 2026-07-31 — Rest timer visibile in background

- **Cosa:** all’avvio recupero notifica sticky “Recupero in corso · termina alle HH:MM”; a fine resta l’alert “Recupero finito”; cancel/skip rimuove entrambe. Channel Android `rest-timer`.
- **Perché:** in background il tick JS non aggiorna la UI; la shade mostra almeno durata/fine senza Live Activity / foreground service.

### 2026-07-21 — Scaffold Expo TypeScript in `mobile/`

- **Cosa:** app Expo Router + TypeScript strict, tema dark TRACCIA, tab principali.
- **Perché:** lasciare Capacitor (WebView) e avere un client nativo vero, senza mischiarlo a Vite.

### 2026-07-21 — Auth dual (cookie web + body mobile)

- **Cosa:** BE accetta refresh da cookie *oppure* body; con `X-Client: mobile` restituisce `refreshToken` nel JSON. Mobile usa SecureStore.
- **Perché:** stesso endpoint per due client; zero breaking change sul web.

### 2026-07-21 — API client + schermate verticali

- **Cosa:** portati Zod schemas + `apiRequest`; schermate Login, Home (oggi + avvia), Programmi, Progressi, Account, Sessione con log set + rest timer (notifiche/haptics Expo).
- **Perché:** riusare i contratti BE già pronti; UI riscritta in RN (CSS web non è riusabile).

### 2026-07-21 — Rimosso Capacitor da `fe/`

- **Cosa:** eliminati `fe/ios`, `fe/android`, dipendenze `@capacitor/*`; rest timer web = beep/vibrate.
- **Perché:** il path nativo è `mobile/`; mantenere Capacitor avrebbe significato due shell native da curare.

### Non fatto (di proposito)

- **`packages/shared` monorepo:** per ora i schema sono copiati in `mobile/src/api`. Si estrae solo se web e mobile divergono o la copia diventa dolorosa.
- **Editor programmi completo su mobile:** lista ok; create/edit resta sul web per ora.
- **Pixel-perfect vs Figma web:** UI funzionale, non clone CSS.

---

## Branch di riferimento

Lavoro iniziale: `feat/mobile-expo-scaffold`.
