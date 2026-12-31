# sessions

A workout session: start, live set logging (also the replay of the offline log), close, session history.

- **Used by:** athlete mobile (session screen, offline sync, history), analytics (per-session totals), athlete home, the coach composition router (client detail history)
- **Public API:** see `index.ts` — routers, `loadSessionHistoryPage`, per-session totals (`computeSessionVolumeKg`, `computeSessionDurationMin`, `groupLoggedSetsBySession`), `deleteSessionsOfUser` (account deletion step)
- **Depends on:** `programs` (program day, set cap, coach-authored check), `assignments` (an athlete starts only on the active program)
- **Backend routes:** `/api/sessions`, `/api/sessions/history`, `/api/sessions/:id`, `/api/sessions/:id/exercises` (the list of exercises as it was when the session started, plus any with sets in it; prescribed sets are the current ones) (`routes/sessions.ts`, `routes/history.ts`); `/api/sessions/:sessionId/sets*` (`routes/sets.ts`); `/api/workouts/:workoutId/sessions` (`workoutSessionsRouter`, mounted in `routes/index.ts` behind the program ownership check)
- **Tables:** `workoutsessions`, `loggedsets`
- **Touches also (reads):** `workouts`, `exercises` (the logged exercise belongs to the session's program)
- **Contract:** `fe/src/api/schemas/session.ts`, `mobile/src/api/schemas/session.ts`
