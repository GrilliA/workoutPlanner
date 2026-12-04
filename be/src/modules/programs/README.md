# programs

Programs and their days, exercises and prescribed sets: athlete self-made programs, coach templates, coach-authored client programs.

- **Used by:** coach web (`fe/src/features/programs`) · athlete mobile (`mobile/src/features/programs`)
- **Public API:** see `index.ts` — routers, `saveWorkoutProgram`, workout access, program-day helpers
- **Depends on:** `catalog` (catalog names and images on exercises)
- **Backend routes:** `/api/workouts/*` (`routes/workouts.ts`, `workoutdays.ts`, `exercises.ts` under `/workouts/:id/exercises`), `/api/exercises/:id`, `/api/coach/templates/*` (`routes/coachtemplates.ts`, mounted by `coachRouter`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `fe/src/api/schemas/workout.ts`, `workoutday.ts`, `exercise.ts` and the mobile copies
- **Touches also:** `routes/workouts.ts` mounts the schedule (`/workouts/:id/schedule`) and sessions (`/workouts/:id/sessions`) routers behind the same ownership check; they move to the composition root when `schedule` and `sessions` become modules. `/coach/clients/:athleteId/programs/:workoutId` stays in `routes/coach.ts` until `clients` moves, because it needs the coach–client link.
