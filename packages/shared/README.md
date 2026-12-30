# packages/shared

Code used by both the coach web panel (`fe/`) and the athlete app (`mobile/`): one source instead of two copies.

- **Only TypeScript sources.** No `package.json`, no `node_modules`, no build step. Each app compiles these files with its own toolchain.
- **Import with `@shared/…`**: `@shared/contracts/workout`, `@shared/schedaTxt`, `@shared/analytics`.
- **Dependencies come from the app.** `zod` resolves to the app's copy (`tsconfig` `paths`, Vite `resolve.dedupe`, Metro `resolver.nodeModulesPaths`), so the bundle has one zod. Do not import React, React Native or browser APIs here: only pure code.
- **Tests** run with the web tests (`cd fe && npm test`); the mobile typecheck also checks these files.

| Folder | Module | What |
| --- | --- | --- |
| `src/contracts/` | `programs`, `schedule` | Zod schemas (the API contract): workouts, program days, exercises (`programs`); day for a date and overrides (`schedule.ts`) |
| `src/schedaTxt/` | `programs` | "Incolla scheda" TXT parser, AI prompt, example, gold tests |
| `src/i18n/` | all | Supported languages, device language pick, `common` and `errors` copy (it, en), `missingTranslationKeys` for the per-module tests |
| `src/analytics/` | `analytics` | Weekly chart model (`buildWeeklyChart`), period options (`STATS_RANGE_OPTIONS`), number and date labels |

`fe/src/api/schemas/{workout,workoutday,exercise,schedule}.ts` and the mobile ones re-export from here, so `@api` imports keep working.
