# nutrition

The coach's side of meal plans (AL): a client's meal plan editor and its last days, meal tags, day templates.

- **Used by:** `pages/coach/clients/detail/nutrition` (`NutritionTab` composes `MealPlanEditor`, `AdherenceCard`, `NutritionEmpty` with the client tabs of `clients`), `pages/coach/mealtags`, `pages/coach/mealtemplates`
- **Public API:** see `index.ts` — `MealTagsPage`, `MealTemplatesPage`, `useClientMealPlan`, `MealPlanEditor`, `AdherenceCard`, `NutritionEmpty`
- **Depends on:** — (the client tabs come from the page as `tabs`, so the module does not import `clients`)
- **Backend:** `be/src/modules/nutrition` (`/coach/meal-tags`, `/coach/meal-plan-templates`, `/coach/clients/:athleteId/meal-plan`, `/coach/clients/:athleteId/meal-logs`)
- **Contract:** `fe/src/api/schemas/mealPlan.ts`, calls in `fe/src/api/mealPlan.ts`
- **Touches also:** `ReorderHandle` lives here because only the meal pieces use it; `utils/createSerialQueue`, `moveItemTo`, `focusFirstInvalid`, `useFocusBackAfterPending` are generic
