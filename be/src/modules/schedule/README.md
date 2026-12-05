# schedule

Which program day falls on a date: weekdays of the program, the athlete's moves of a day to another date (overrides), today and the week.

- **Used by:** sessions (day to start today), athlete home (today and the week); the `/schedule` routes have no screen today
- **Public API:** see `index.ts` — `workoutScheduleRouter`, `resolveWorkoutDayForDate`, `resolveWorkoutDaysForWeek`, `ResolvedWorkoutDay`
- **Depends on:** `programs` (program days, ownership)
- **Backend routes:** `/api/workouts/:workoutId/schedule/today`, `/week`, `/overrides`, `/overrides/:date` (`routes.ts`, mounted in `routes/index.ts` after `workoutsRouter`, whose athlete check keeps coach programs read-only)
- **Tables:** `workoutscheduleoverrides`
- **Touches also (reads):** `workoutdays`, `workoutdayweekdays`
- **Contract:** `fe/src/api/schemas/workoutday.ts`, `mobile/src/api/schemas/workoutday.ts` (schedule responses)
