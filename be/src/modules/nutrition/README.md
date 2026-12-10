# nutrition

Meal plans ("Alimentazione", never "Dieta" in the copy): the coach's meal tags and day templates, each client's meal plan, the athlete's meal logs and how the plan is followed. Roadmap AL, contract [`docs/contracts/al-piano-pasti.md`](../../../../docs/contracts/al-piano-pasti.md).

- **Used by:** coach web (client tab Alimentazione, Tag pasti, Template pasti) · athlete mobile (mode switch, AL6/AL7 screens) · `home` (the `nutrition` summary of `/athlete/home`)
- **Public API:** see `index.ts` — `coachMealPlanRouter`, `athleteMealPlanRouter`, `athleteNutritionFrom`, `loadActiveMealPlanSummary`, `AthleteNutrition`
- **Depends on:** `coaching` (`findLinkedCoachId`), `subscriptions` (`findClientAthleteId`, field checks, `daysBetween`)
- **Backend routes:** `routes/coachmealplan.ts` (mounted by `coachRouter`): `/api/coach/meal-tags`, `/api/coach/meal-plan-templates`, `/api/coach/clients/:athleteId/meal-plan`, `/api/coach/clients/:athleteId/meal-logs`. `routes/athletemealplan.ts` (mounted by `athleteRouter`): `/api/athlete/meal-plan/today`, `/api/athlete/meal-logs`
- **Tables:** `mealtags`, `mealplans`, `mealplanmeals`, `mealplanitems`, `meallogs`, `mealplantemplates`, `mealplantemplatemeals`. The plan points at `coachathletes` with `ON DELETE CASCADE`: unlinking deletes plan, meals, items and logs, so `coaching` registers no unlink step for it
- **Contract:** `fe/src/api/schemas/mealPlan.ts` (coach), `mobile/src/api/schemas/athletehome.ts` (`nutrition`)
