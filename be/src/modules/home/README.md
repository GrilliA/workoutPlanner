# home

The athlete's Home in one call: programs to show, today's day, the week strip, the next days, the upcoming coach program, recent sessions and the coaching status.

- **Used by:** athlete mobile (`mobile/src/features/home`)
- **Public API:** see `index.ts` — `athleteHomeRouter`
- **Depends on:** `schedule` (day for a date and a week), `programs` (program days), `sessions` (per-session volume), `assignments` (active and upcoming program), `coaching` (linked coach), `subscriptions` (coaching status), `analytics` (rolling window), `nutrition` (meal plan summary)
- **Backend routes:** `GET /api/athlete/home` (`routes.ts`, mounted by `routes/athlete.ts` behind the athlete role check)
- **Tables:** none
- **Touches also (reads):** `workouts`, `workoutdays`, `workoutsessions`, `loggedsets`
- **Contract:** `mobile/src/api/schemas/athletehome.ts`
