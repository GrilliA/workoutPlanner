# programs

Programs and their days, exercises and prescribed sets: athlete self-made programs, coach templates, coach-authored client programs.

- **Used by:** coach web (`fe/src/features/programs`) · athlete mobile (`mobile/src/features/programs`)
- **Public API:** see `index.ts` — routers, `saveWorkoutProgram`, workout access, program-day helpers, `MAX_SETS_PER_EXERCISE` (also the highest set a session logs), `deleteWorkoutsOfUser` (account deletion step)
- **Depends on:** `catalog` (catalog names and images on exercises), `auth` (`lockActiveUser`)
- **Backend routes:** `/api/workouts/*` (`routes/workouts.ts`, `workoutdays.ts`, `exercises.ts` under `/workouts/:id/exercises`), `/api/exercises/:id`, `/api/coach/templates/*` (`routes/coachtemplates.ts`, mounted by `coachRouter`)
- **Editing keeps the history:** a removed exercise or day is archived (`archived_at`), never deleted, because logged sets point to it. Every read of the current program filters on it. An exercise that becomes another one (`isSameExercise`) gets a new row.
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `packages/shared/src/contracts/` (workout, workoutday, exercise)
- **Touches also:** `/coach/clients/:athleteId/programs/:workoutId` stays in `routes/coach.ts` until `clients` moves, because it needs the coach–client link.
