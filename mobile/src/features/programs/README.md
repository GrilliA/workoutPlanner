# programs

The athlete builds and edits their own programs: days, exercises, prescribed sets, weekdays, paste from text.

- **Used by:** `app/workout/new.tsx`, `app/workout/[workoutId].tsx`; `sessions` uses `exerciseHeading` / `exerciseEnglishLine`
- **Public API:** see `index.ts` (`NewProgramScreen`, `WorkoutBuilder`, `workoutDraftFromServer`, `deleteNewProgramDraft`, exercise name helpers)
- **Flow:** `ProgramStart` (weekdays and model, or pasted text) → `WorkoutBuilder` (one screen, one save) → `ProgramSaved`. Pure edits in `programEditing.ts` and `prescriptionEditing.ts`
- **On the phone:** a new program not saved yet lives in `program/<userId>/new-program.json` (`programDraftFile.ts`)
- **Depends on:** `catalog` (`ExerciseMediaFlip`, `COMMON_EXERCISES`)
- **Backend:** `be/src/modules/programs` (`/workouts/*`, `/exercises/:id`)
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `packages/shared/src/contracts/` (re-exported by `src/api/schemas`)
- **Touches also:** `packages/shared/src/schedaTxt` (TXT parser shared with the web)
