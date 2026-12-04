# programs

Program builder: the coach builds templates and client programs, the athlete builds their own programs.

- **Used by:** coach web (templates, client programs, new assignment) · athlete mobile (`mobile/src/features/programs`)
- **Public API (web):** `CreateWorkout`, `ExerciseRow`, `SchedaTxtPaste`, `ParsedScheda`, `mapDraftToProgramInput`, `WEEKDAY_LABELS_SHORT`, template and client-program load/save (`programapi.ts`)
- **Depends on:** `catalog` (`ExercisePicker`, `CatalogFlip`, `PickerExercise`)
- **Backend:** `be/src/modules/programs` (`/workouts/*`, `/exercises/:id`, `/coach/templates/*`); `/coach/clients/:athleteId/programs/:workoutId` still in `routes/coach.ts`
- **Tables:** `workouts`, `workoutdays`, `workoutdayweekdays`, `exercises`, `exercisesets`
- **Contract:** `fe/src/api/schemas/workout.ts`, `workoutday.ts`, `exercise.ts` (and the mobile copies), to move into `packages/shared`
- **Touches also:** `pages/coach/templates`, `pages/coach/programs`, `pages/coach/assignments/new` (thin pages that compose this module)
