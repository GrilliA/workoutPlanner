# catalog

Exercise catalog on the web: search as you type, translated names, the photo that flips between start and end position.

- **Used by:** `programs` (exercise form and exercise row)
- **Public API:** `ExercisePicker`, `CatalogFlip`, `PickerExercise`, `EMPTY_PICKER_EXERCISE`
- **Depends on:** —
- **Backend:** `be/src/modules/catalog` (`/catalog/facets`, `/catalog/exercises`)
- **Tables:** `exercisecatalog`
- **Contract:** `fe/src/api/schemas/catalog.ts` (and the mobile copy)
