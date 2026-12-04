# programs

The athlete builds and edits their own programs: days, exercises, prescribed sets, weekdays, paste from text.

- **Used by:** `app/workout/new.tsx`, `app/workout/[workoutId].tsx`; `sessions` uses `exerciseHeading` / `exerciseEnglishLine`
- **Public API:** see `index.ts` (drafts, `WorkoutBuilder`, `SetPrescriptionEditor`, `WeekdayChips`, `ProgramExerciseCard`, exercise name helpers)
- **Depends on:** `catalog` (`ExerciseMediaFlip`)
- **Backend:** `be/src/modules/programs` (`/workouts/*`, `/exercises/:id`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `packages/shared/src/contracts/` (re-exported by `src/api/schemas`)
- **Touches also:** `packages/shared/src/schedaTxt` (TXT parser shared with the web)
