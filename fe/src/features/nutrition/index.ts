// Public API of the nutrition module. Outside src/features/nutrition import only from "@features/nutrition".

// Coach pages (routes /meal-tags, /meal-templates)
export { MealTagsPage } from "./mealTagsPage";
export { MealTemplatesPage } from "./mealTemplatesPage";

// Client meal plan pieces, composed by pages/coach/clients/detail/nutrition
export { useClientMealPlan } from "./api/useClientMealPlan";
export { AdherenceCard } from "./adherenceCard";
export { MealPlanEditor } from "./mealPlanEditor";
export { NutritionEmpty } from "./nutritionEmpty";
