# catalog

Exercise catalog: search with facets, translated names, images.

- **Used by:** coach web and athlete mobile (exercise picker in the program builder)
- **Public API:** `catalogRouter`, `applyCatalogI18n`, `deriveImageUrlEnd`, `CatalogI18nMap`
- **Depends on:** —
- **Backend routes:** `/api/catalog/facets`, `/api/catalog/exercises`, `/api/catalog/exercises/:id`
- **Tables:** `exercisecatalog` (seeded by `scripts/seedExerciseCatalog.ts` from `be/data/`)
- **Contract:** `fe/src/api/schemas/catalog.ts` and the mobile copy
