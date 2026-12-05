# programs

Programs and their days, exercises and prescribed sets: athlete self-made programs, coach templates, coach-authored client programs.

- **Used by:** coach web (`fe/src/features/programs`) · athlete mobile (`mobile/src/features/programs`)
- **Public API:** see `index.ts` — routers, `saveWorkoutProgram`, workout access, program-day helpers, `MAX_SETS_PER_EXERCISE` (also the highest set a session logs)
- **Depends on:** `catalog` (catalog names and images on exercises)
- **Backend routes:** `/api/workouts/*` (`routes/workouts.ts`, `workoutdays.ts`, `exercises.ts` under `/workouts/:id/exercises`), `/api/exercises/:id`, `/api/coach/templates/*` (`routes/coachtemplates.ts`, mounted by `coachRouter`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `packages/shared/src/contracts/` (workout, workoutday, exercise)
- **Touches also:** `routes/workouts.ts` mounts the schedule router (`/workouts/:id/schedule`) behind the program ownership check; it moves to the composition root when `schedule` becomes a module, as the sessions router did (`routes/index.ts`). `/coach/clients/:athleteId/programs/:workoutId` stays in `routes/coach.ts` until `clients` moves, because it needs the coach–client link.
