# Contesto backend workoutPlanner

Indice di fonti compilato il 2026-12-30: non sostituisce il codice, rileggi le fonti prima di agire.

## Fonti

| Area | Fonte e conseguenza |
| --- | --- |
| Istruzioni | `AGENTS.md`, `docs/guidelines/{be,modules,code-style,i18n,git}.md` |
| Runtime | `be/package.json`: Node 22, Express 5, Drizzle, Postgres 16, TypeScript |
| API | `be/src/routes/index.ts` monta i router dei moduli sotto `/api`. Access token JWT in `utils/accessToken.ts`, middleware `requireAuth`. Contratti in `docs/contracts/` e Zod in `packages/shared` o `*/src/api/schemas` |
| Moduli | `be/src/modules/<modulo>`: ogni tabella ha un solo modulo che la scrive (`docs/guidelines/modules.md`) |
| Dati | `be/src/db/schema`, migrazioni in `be/drizzle`. Il migratore salta senza avvisi le migrazioni con `when` più vecchio dell'ultima applicata |
| Asincrono | Nessuna coda e nessun worker |
| Side effect | Email con nodemailer, solo se SMTP è configurato |
| Consumer | `fe/src/api`, `mobile/src/api`, `landing/` (waitlist), APK già installati |

## Dove vanno i test

| Voce | Valore |
| --- | --- |
| Destinazione delle prove BE | Unit accanto al servizio (`modules/*/services/*.test.ts`), flussi HTTP in `be/src/e2e/*.e2e.test.ts` |
| Scrittura | Fa parte dell'implementazione, prova rossa inclusa |
| Esecuzione | Unit senza database. E2E solo su `smoke_test` locale, mai `workout_planner` né Neon/Railway |
| Prove di frontend | Vedi frontend-orchestrator |

## Comandi

| Comando | Uso ed effetti |
| --- | --- |
| `cd be && npx tsc --noEmit && npm test` | Statici e unit |
| `cd be && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/smoke_test JWT_ACCESS_SECRET=local npm run db:migrate` | Migra il database di prova |
| stesse variabili, `npm run test:e2e` | Flussi HTTP reali |
| `cd be && npx drizzle-kit check` | Coerenza delle migrazioni |

## Discrepanze note

- `npm run db:push` cancella in locale alcuni indici che lo schema non dichiara (`WORKBOOK.md`, 2026-09-08): per i test usare `db:migrate`.
- Errori: `{ error, code }` nei moduli tradotti, solo `error` negli altri. Il testo inglese di `error` non si cambia: l'APK installato lo usa.
