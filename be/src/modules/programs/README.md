# programs

Programs and their days, exercises and prescribed sets: athlete self-made programs, coach templates, coach-authored client programs.

- **Used by:** coach web (`fe/src/features/programs`) · athlete mobile (`mobile/src/features/programs`)
- **Public API:** see `index.ts` — routers, `saveWorkoutProgram`, workout access, program-day helpers (`listWorkoutDaysForWorkout` for schedule), `MAX_SETS_PER_EXERCISE` (also the highest set a session logs)
- **Depends on:** `catalog` (catalog names and images on exercises)
- **Backend routes:** `/api/workouts/*` (`routes/workouts.ts`, `workoutdays.ts`, `exercises.ts` under `/workouts/:id/exercises`), `/api/exercises/:id`, `/api/coach/templates/*` (`routes/coachtemplates.ts`, mounted by `coachRouter`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `packages/shared/src/contracts/` (workout, workoutday, exercise)
- **Touches also:** the sessions and schedule routers under `/workouts/:workoutId/` are mounted in `routes/index.ts` (`requireOwnWorkout`); the athlete check of `workoutsRouter` still keeps coach programs read-only for schedule overrides. `/coach/clients/:athleteId/programs/:workoutId` stays in `routes/coach.ts` until `clients` moves, because it needs the coach–client link.
