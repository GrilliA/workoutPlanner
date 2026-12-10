// Public API of the nutrition module. Outside src/modules/nutrition import only from here.

// Routers (mounted by coachRouter and athleteRouter)
export { coachMealPlanRouter } from "./routes/coachmealplan";
export { athleteMealPlanRouter } from "./routes/athletemealplan";

// The athlete home's nutrition summary
export { athleteNutritionFrom } from "./services/athleteNutrition";
export type { AthleteNutrition } from "./services/athleteNutrition";
export { loadActiveMealPlanSummary } from "./services/mealPlanAccess";

// The e2e checks that a plan at the limits passes the same validation as the route
export { validateMealPlanInput } from "./services/mealPlanValidation";
