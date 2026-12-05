# home

The athlete's home: today's program day, the week, the next days, recent sessions, the coach program that starts later, the coaching status.

- **Used by:** athlete mobile (`features/home`), `routes/athlete.ts` (`loadAthleteCoaching` for `GET /athlete/coach`)
- **Public API:** `athleteHomeRouter`, `loadAthleteCoaching`
- **Depends on:** `schedule`, `sessions`, `analytics` (rolling week), `assignments`, `coaching`, `subscriptions`, `programs` (program days)
- **Backend routes:** `GET /api/athlete/home` (`routes.ts`, mounted by `athleteRouter`)
- **Tables:** none of its own
- **Touches also (reads):** `workouts`, `workoutdays`, `workoutsessions`, `loggedsets`
- **Contract:** `mobile/src/api/schemas/athletehome.ts`
