# Contesto frontend workoutPlanner (web e mobile)

Indice di fonti compilato il 2026-12-30: non sostituisce il codice, rileggi le fonti prima di agire. «Frontend» qui vale per il pannello coach (`fe/`) e per l'app atleta (`mobile/`).

## Fonti

| Area | Fonte e conseguenza |
| --- | --- |
| Istruzioni | `AGENTS.md`, `docs/guidelines/{agents,code-style,fe,modules,i18n,git}.md`. Nomi nuovi: proporre 2–3 opzioni, salvo delega esplicita dell'utente |
| Prodotto | `WORKBOOK.md` (decisioni e roadmap), `docs/plans/`, `docs/contracts/`. Web = coach, mobile = atleta |
| Runtime | `fe/package.json` (React 19, Vite, wouter, Zod 4), `mobile/package.json` (Expo, React Native, Expo Router). Nessun workspace npm: tre `node_modules` |
| Moduli | `fe/src/features/<modulo>`, `mobile/src/features/<modulo>`: da fuori si importa solo l'index o `mappers/`. Codice comune in `packages/shared` (`@shared/…`) |
| Contratti e auth | `fe/src/api` e `mobile/src/api` (`apiRequest` + Zod). Web: cookie httpOnly per il refresh. Mobile: header `X-Client: mobile` e SecureStore |
| Stato | Web: `useQuery` / `useMutation` interni, senza cache. Niente `useCallback` / `useMemo` di default |
| UI e stile | Design Sole: `fe/src/styles/tokens.css`, `mobile/src/theme/colors.ts`. Testo su arancio sempre cacao, mai bianco. Solo token nel CSS |
| Catalogo componenti | Storybook in `fe` (`npm run build-storybook`), storie accanto ai componenti |
| Copy | Italiano lingua di partenza, inglese seconda; `locales/{it,en}.json` per modulo. «Alimentazione», mai «Dieta» |

## Dove vanno i test

| Voce | Valore |
| --- | --- |
| Destinazione delle prove FE | Nel repository: unit su mapper e utilità accanto al file (`*.test.ts`), flussi del pannello in `fe/e2e/*.spec.ts` (Playwright) |
| Regole | `fe/e2e/README.md`: titoli e passi in italiano, elementi per ruolo ed etichetta, dati creati dalle API |
| Scrittura | Fa parte dell'implementazione, prova rossa inclusa |
| Esecuzione | Solo su un database di prova (`qa_scratch`), mai `workout_planner` né la produzione |
| Mobile | Unit su funzioni pure. L'app sul telefono non è verificabile dall'agente: Not Run |
| Prove di backend | Vedi backend-orchestrator |

## Comandi

| Comando | Uso ed effetti |
| --- | --- |
| `cd fe && npm run lint && npx tsc -b && npm test` | Statici e unit del web e di `packages/shared` |
| `cd fe && npm run build && npm run build-storybook` | Build, come in CI |
| `cd fe && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qa_scratch npm run qa` | Playwright: migra il database di prova, avvia API (3005) e Vite (5273) |
| `cd mobile && npm run typecheck && npm run typecheck:test` | Statici del mobile |
| `node scripts/check-module-boundaries.mjs` · `node scripts/check-contrast.mjs` | Confini dei moduli e contrasto |

## Discrepanze note

- `AGENTS.md` dice «UI copy is Italian»: vale insieme a `i18n.md`. Le app partono in italiano finché `FOLLOW_DEVICE_LANGUAGE` è `false`.
- L'app mobile punta alla produzione (`mobile/src/api/config.ts`): un cambio di contratto deve restare compatibile con l'APK già installato.
- Un merge su `main` pubblica il pannello su GitHub Pages: è un rilascio e lo decide l'utente.
