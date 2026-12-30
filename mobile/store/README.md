# Scheda Google Play

Materiale per la prima pubblicazione di Traccia. Le risposte sotto descrivono l'app al 2026-12-30: vanno riviste a ogni funzione nuova che raccoglie dati.

## File

| File | Uso |
| --- | --- |
| `icon-512.png` | Icona della scheda |
| `feature-graphic.png` | Grafica in primo piano, 1024 × 500 |
| `screenshots/*.png` | Telefono, 1080 × 1920. Nascono da `docs/screenshots` (dati di prova, 25 novembre 2026) |

## Testi (italiano)

**Nome (max 30):** Traccia: scheda allenamento

**Descrizione breve (max 80):** La scheda del tuo coach sul telefono. Segna le serie, anche senza rete.

**Descrizione completa:**

Traccia è l'app per seguire la tua scheda in palestra, una serie alla volta.

Se hai un coach, ricevi la scheda sul telefono appena te la assegna. Se ti alleni da solo, la crei tu: scegli gli esercizi dal catalogo oppure incolli una scheda già scritta.

Cosa fai con Traccia:
• Apri l'app e sai già quale allenamento tocca oggi
• Segni peso e ripetizioni, serie dopo serie
• Segui il recupero con il timer
• Ti alleni anche senza rete: le serie si salvano sul telefono e partono quando torna la connessione
• Guardi allenamenti, volume e record nel tempo
• Colleghi il tuo coach con un codice, e lui vede i tuoi progressi

Traccia non dà indicazioni mediche. Prima di iniziare un programma di allenamento, chiedi al tuo medico.

## Contenuti dell'app (Play Console)

| Sezione | Risposta |
| --- | --- |
| Categoria | Salute e fitness |
| Norme sulla privacy | `https://grillia.github.io/workoutPlanner/landing/privacy/` (da pubblicare) |
| Eliminazione account | `https://grillia.github.io/workoutPlanner/delete-account` |
| Annunci | No |
| Accesso all'app | Serve il login: creare un atleta di prova con scheda assegnata e alcune sessioni. Istruzioni in inglese. L'account non va mai eliminato |
| App per la salute | Attività e fitness |
| Pubblico di destinazione | Da decidere (proposta: 18+) |
| Sveglie esatte (se richiesto) | `SCHEDULE_EXACT_ALARM`: il timer di recupero, avviato dall'utente, avvisa al secondo giusto anche a schermo spento. Senza permesso l'app funziona lo stesso |

### Sicurezza dei dati

| Domanda | Risposta |
| --- | --- |
| Dati raccolti | Nome (facoltativo), email, ID utente, dati di fitness (schede, serie, pesi, ripetizioni, orari) |
| Scopo | Funzionalità dell'app e gestione dell'account |
| Dati condivisi con terzi | No. Il coach vede i dati solo se l'atleta si collega con il suo codice |
| Criptati in transito | Sì |
| L'utente può chiederne l'eliminazione | Sì, dall'app e dal web |
| Statistiche, pubblicità, posizione, contatti, foto | Non raccolti |
