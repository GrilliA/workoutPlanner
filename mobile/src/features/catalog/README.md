# catalog

Exercise catalog on mobile. Today: the start/end photo flip. Search and hydration still live in `src/api/` (`catalog.ts`, `catalogMedia.ts`, `hydrateCatalog.ts`), with every other API call.

- **Used by:** `programs` (program cards, exercise sheet) · `sessions` (exercise card)
- **Public API:** `ExerciseMediaFlip`
- **Depends on:** —
- **Backend:** `be/src/modules/catalog` (`/catalog/facets`, `/catalog/exercises`)
- **Tables:** `exercisecatalog`
- **Contract:** `src/api/schemas/catalog.ts`
