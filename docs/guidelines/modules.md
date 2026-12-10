# Modules

Every feature is a **module** with one English name (15 modules), used in every app. When you touch `clients` you work in `fe/src/features/clients`, `mobile/src/features/clients` and `be/src/modules/clients`, and nothing else unless the module README says so.

## Modules

| Module | What it does | Web | Mobile | Backend | Depends on | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `auth` | Login, register, tokens, password, profile | ✓ | ✓ | ✓ | — | moved |
| `coaching` | Coach–athlete link: invite code, link, unlink | ✓ | ✓ | ✓ | auth (mobile: settings sub-screen), home (mobile: status row) | moved |
| `today` | Coach inbox and activity feed | ✓ | | ✓ | clients, subscriptions, assignments, analytics | moved |
| `clients` | Coach's client list with status (subscription, activity, risk), client detail pieces | ✓ | | ✓ | auth, coaching, subscriptions | moved |
| `subscriptions` | Subscriptions, payments, pauses, offers, coaching status for the athlete | ✓ | | ✓ | coaching | moved |
| `business` | Coach money KPIs | ✓ | | ✓ | subscriptions | moved |
| `analytics` | Coach KPIs and alerts, athlete progress | ✓ | ✓ | ✓ | sessions, coaching | moved |
| `programs` | Program builder: templates, client programs, athlete programs | ✓ | ✓ | ✓ | catalog | moved |
| `assignments` | Program assigned to a client, athlete's active program, programs of a client | ✓ | ✓ | ✓ | programs, coaching | moved |
| `catalog` | Exercise catalog search, media, i18n | ✓ | ✓ | ✓ | — | moved |
| `schedule` | Today's program day, week, overrides | | | ✓ | programs | moved (backend + shared contract; no screens: the Home week strip comes from `home`) |
| `home` | Athlete home screen | | ✓ | ✓ | schedule, sessions, assignments, coaching, subscriptions | moved |
| `sessions` | Live session, rest timer, offline log and sync, session history | | ✓ | ✓ | programs, assignments | moved |
| `waitlist` | Landing waitlist signups | | | ✓ | — | moved |
| `nutrition` | Meal plans (AL): meal tags, day templates, client meal plan, meal logs, mode switch | ✓ | ✓ | ✓ | coaching, subscriptions | moved (AL1–AL5 ported from the old `main-diet`) |

Order: one module per branch, **vertical** (web + backend + mobile together). Visual map: the "Architettura a moduli" artifact.

## Rules

1. **One name, three places.** `fe/src/features/<module>/`, `mobile/src/features/<module>/`, `be/src/modules/<module>/`. Android: `feature/<module>/`.
2. **Enter through the index.** Outside a module, import only its index, or its `mappers/` folder for pure helpers (no components, no API calls: safe in Node tests). The index: `@features/<module>` on the web, `../<module>` (or `src/features/<module>` from `app/`) on mobile, `../modules/<module>` on the backend. `node scripts/check-module-boundaries.mjs` checks all three apps in CI (job "Module boundaries"); on the web ESLint (`no-restricted-imports`) also flags it in the editor. A folder is checked once it has a `README.md`.
3. **Shared code.** Pure code both apps need (contracts, parsers, mappers) lives in `packages/shared`, imported as `@shared/…`. No React, React Native or imports from the apps there (checked by the same script).
4. **Dependencies go one way.** A module lists what it depends on in its README. No cycles: if two modules need the same thing, it moves to shared code.
5. **Pages compose, modules don't nest.** The client detail page puts `clients`, `subscriptions` and `analytics` side by side; a module never imports another module's screens. On the backend the composition routers are `routes/coach.ts` and `routes/athlete.ts`: they mount module routers and keep the endpoints that combine several modules (client detail, reset password). A workflow that must write several modules' tables in one transaction runs steps the owners register in `routes/index.ts` (see the unlink steps in `modules/coaching`).
6. **Every table has one owner** (see below). Only the owner writes it. Another module may read it in a join of its own query; list it under "Touches also" in the README.
7. **The contract is the boundary.** Clients never see database rows, only the module's Zod contract.

## Data and contracts

```
db/schema (Drizzle, all tables)        ← one place, migrations in be/drizzle
        ↓ only the owner module's services read and write
be/src/modules/<module>/services       ← map rows → contract shape
        ↓
Zod contract  <module>                  ← request and response shapes
        ↓ same schema on both sides
fe / mobile  features/<module>          ← parse responses with the contract
```

- **Change the database** (column, table, index): schema + migration + the owner's service mapping. The contract stays the same, so web and mobile do not change.
- **Change the contract**: it is an API change. Update backend, web and mobile in the same PR.
- The schema stays in `be/src/db/schema/`, one file per table, as today.
- Contracts move into `packages/shared/src/contracts/` one module at a time (see [`packages/shared/README.md`](../../packages/shared/README.md)); `fe/src/api/schemas/` and `mobile/src/api/schemas/` re-export them. Moved: `programs` (workout, workoutday, exercise), `schedule`. Shared mappers: `analytics` (weekly chart, period options, labels in `@shared/analytics`). Still two copies: the others; `catalog` differs on purpose (mobile accepts missing fields).
- API URLs stay as they are today (`/coach/clients`, `/workouts`…). Modules own them; renaming them is a separate decision.

### Table owners

| Module | Tables (`be/src/db/schema/`) |
| --- | --- |
| `auth` | `users`, `refreshTokens`, `passwordResetTokens` |
| `coaching` | `coachathletes`, `coachinvitecodes` |
| `today` | `coachinboxhandled` |
| `clients` | none (reads others in its snapshot queries) |
| `subscriptions` | `clientsubscriptions`, `subscriptionpayments`, `subscriptionpauses`, `coachoffers` |
| `programs` | `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets` |
| `catalog` | `exercisecatalog` |
| `assignments` | `programassignments` |
| `schedule` | `workoutscheduleoverrides` |
| `sessions` | `workoutsessions`, `loggedsets` |
| `waitlist` | `waitlistsignups` |
| `nutrition` | `mealtags`, `mealplans`, `mealplanmeals`, `mealplanitems`, `meallogs`, `mealplantemplates`, `mealplantemplatemeals` |

`users` is read by many modules (names, roles): they read it through `auth` services or a join in their own query, never write it.

## Anatomy

```
fe/src/features/<module>/          be/src/modules/<module>/
├── index.ts      public API       ├── index.ts      exports the router
├── README.md                      ├── README.md
├── api/          data hooks       ├── routes.ts     thin handlers
├── mappers/      pure + tests     ├── services/     logic, row → contract
├── types.ts                       └── access.ts     who can see what
└── <component>/
```

Mobile mirrors the web layout. Middleware, `db/`, config and `utils/` (helpers every module uses, such as `utils/romeCalendar.ts`, like the web and mobile ones) stay in `be/src/`. When a module has several route files, use `routes/` instead of `routes.ts` (see `modules/programs`).

On mobile, pure files that are unit-tested (`*Draft.ts`, mappers) import siblings by relative path, not through an index that also exports React Native components: an index pulls those components into the Node test run.

## Module README

Each module starts its `README.md` with:

```md
# <module>

<one line: what it does>

- **Used by:** coach web · athlete mobile · …
- **Public API:** what `index.ts` exports
- **Depends on:** other modules, or —
- **Backend:** routes and URLs
- **Tables:** owned tables
- **Contract:** where its Zod schemas live
```

## Before a PR

- Every changed file is inside the module you named in the branch, or in its README's "touches also" list.
- `node scripts/check-module-boundaries.mjs` passes (and `npm run lint` in `fe`).
- If you changed a contract, backend, web and mobile change together.
