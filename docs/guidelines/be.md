# Backend (`be/`)

Express + Drizzle + Postgres.

- Route handlers may have side effects (DB, HTTP); keep them **thin**
- Validation and query building: pure helpers where it helps readability
- Routes and services move into `src/modules/<module>/` one module per branch; tables stay in `src/db/schema/` with one owner module each. See [`modules.md`](modules.md)
- Error bodies are `{ error, code }` constants (`modules/<module>/errors.ts`, `utils/commonErrors.ts`); see [`i18n.md`](i18n.md). Modules not migrated yet still send `{ error }`
- Files are **lowercase**: `routes/workouts.ts`, `routes/exercises.ts`
- Dev credentials in `be/.env`: `postgres:postgres` (must match `docker-compose.yml`)
