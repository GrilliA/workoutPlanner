# AGENTS.md — workoutPlanner

Read this before changing code. FE/BE style, git, and agent process live in [Guidelines](#guidelines), not here.

## Dev environment

```bash
# Database
npm run db:up          # Postgres via Docker Compose
npm run db:push        # sync schema in dev (quick)
npm run db:generate    # create SQL migration in be/drizzle/
npm run db:migrate     # apply migrations

# Backend (port 3005)
cd be && npm run dev
cd be && npm test     # unit tests (stats, schedule helpers)

# Frontend web (Vite, proxy /api → localhost:3005)
cd fe && npm run dev
# QA in the browser (Playwright, scratch DB): see fe/e2e/README.md
cd fe && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qa_scratch npm run qa

# Mobile native (Expo React Native — requires Node ≥22)
cd mobile && npm start            # Expo Dev Tools (i / a for simulators)
cd mobile && npm run typecheck

# Android native (Kotlin + Compose — requires JDK 17 + Android SDK)
cd apps/android && ./gradlew lintDebug testDebugUnitTest assembleDebug

# Landing (Astro, static, Node >= 22.22). Pages: https://grillia.github.io/workoutPlanner/landing/
cd landing && npm run dev         # :4321
cd landing && npm run check && npm run build
```

**CI:** push or PR to `main` → GitHub Actions (`.github/workflows/ci.yml`): `be` typecheck + test, `fe` lint + build, `mobile` typecheck, `landing` check + build (Node 22), `android` lint + unit tests + assembleDebug (JDK 17), module boundaries (`node scripts/check-module-boundaries.mjs`).

**GitHub Pages** (`.github/workflows/pages.yml`): one artifact. Coach panel at https://grillia.github.io/workoutPlanner/, waitlist at https://grillia.github.io/workoutPlanner/landing/.

- `be/.env` credentials: `postgres:postgres` (must match `docker-compose.yml`)
- Frontend web: relative `/api/...` URLs; Vite proxies them in dev
- **Native** (`mobile/`): API base in `mobile/src/api/config.ts` (Railway prod). Auth: `X-Client: mobile` header + SecureStore. Web keeps httpOnly cookies.
- UI copy: **Italian** source, English translation, through i18next — see [`docs/guidelines/i18n.md`](docs/guidelines/i18n.md) (modules not migrated yet still have Italian in the code)
- React: no default `useCallback` / `useMemo` — see [`docs/guidelines/fe.md`](docs/guidelines/fe.md)
- Log / roadmap: `WORKBOOK.md`
- Mobile onboarding: [`mobile/README.md`](mobile/README.md)

## Repository layout

```
workoutPlanner/
├── be/                 # Express + Drizzle + Postgres
├── fe/                 # React + Vite (coach panel)
├── mobile/             # Expo React Native (athlete)
├── landing/            # Astro static waitlist (GitHub Pages /landing/)
├── apps/android/       # Kotlin + Compose (athlete, native)
├── packages/shared/    # TS shared by fe and mobile: Zod contracts, parsers (@shared/…)
├── docs/guidelines/    # conventions split by area
├── WORKBOOK.md
└── AGENTS.md
```

| Path | Purpose |
| --- | --- |
| `fe/src/pages/` | Screen + feature folder (not under `components/`) |
| `fe/src/features/` | Feature modules; import only via `@features/<module>`. See [`docs/guidelines/modules.md`](docs/guidelines/modules.md) |
| `fe/src/components/` | Shared UI primitives (`appShell/`, `errorBoundary/`) |
| `mobile/app/` | Expo Router routes |
| `mobile/src/api/` | HTTP + Zod (same contract as web, mobile auth) |
| `landing/` | Pre-launch waitlist. `PUBLIC_WAITLIST_ENDPOINT` at build time |
| `apps/android/app/src/main/java/com/traccia/android/` | Native app sources (core/ + feature/) |

FE component folders are **camelCase** (`errorBoundary/ErrorBoundary.tsx`). Details: [`docs/guidelines/fe.md`](docs/guidelines/fe.md).

## Guidelines

| Area | File |
| --- | --- |
| Agent process (names, finish check, ask with options) | [`docs/guidelines/agents.md`](docs/guidelines/agents.md) |
| Modules (one name per feature in web, mobile, backend; contracts; table owners) | [`docs/guidelines/modules.md`](docs/guidelines/modules.md) |
| Code style, all packages (names, simple code, pragmatic functional) | [`docs/guidelines/code-style.md`](docs/guidelines/code-style.md) |
| i18n (copy files, error codes, migration) | [`docs/guidelines/i18n.md`](docs/guidelines/i18n.md) |
| Git / branch / commit | [`docs/guidelines/git.md`](docs/guidelines/git.md) |
| Frontend web (folders, React, CSS, API) | [`docs/guidelines/fe.md`](docs/guidelines/fe.md) |
| Backend | [`docs/guidelines/be.md`](docs/guidelines/be.md) |
| Mobile | [`mobile/README.md`](mobile/README.md) |
| Android | [`docs/guidelines/android.md`](docs/guidelines/android.md) — onboarding: [`apps/android/README.md`](apps/android/README.md) |
| Decisions and roadmap | [`WORKBOOK.md`](WORKBOOK.md) |
| Agent team (orchestrators, roles, gates) | [`.codex/skills/orchestration-core/README.md`](.codex/skills/orchestration-core/README.md): use `frontend-orchestrator` for `fe/` and `mobile/`, `backend-orchestrator` for `be/` |
