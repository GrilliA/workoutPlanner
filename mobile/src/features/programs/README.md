# programs

The athlete builds and edits their own programs: days, exercises, prescribed sets, weekdays, paste from text.

- **Used by:** `app/workout/new.tsx`, `app/workout/[workoutId].tsx`; `sessions` uses `exerciseHeading` / `exerciseEnglishLine`
- **Public API:** see `index.ts` (drafts, `WorkoutBuilder`, `SetPrescriptionEditor`, `WeekdayChips`, `ProgramExerciseCard`, exercise name helpers)
- **Depends on:** `catalog` (`ExerciseMediaFlip`)
- **Backend:** `be/src/modules/programs` (`/workouts/*`, `/exercises/:id`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `src/api/schemas/workout.ts`, `workoutday.ts`, `exercise.ts` (equal to the web copies)
- **Touches also:** `src/schedatxt/parseSchedaTxt.ts`, the mobile copy of the web parser (kept equal by `fe/src/features/programs/schedatxt/gold.test.ts`)
