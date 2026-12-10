# nutrition

The athlete's side of meal plans (AL): the Allenamento / Alimentazione switch, the tab bar per mode and the nutrition screens (placeholders until AL6/AL7).

- **Used by:** `app/(app)/_layout.tsx` (`AppModeProvider`, `isTabHiddenInMode`), `app/(app)/index.tsx`, `app/(app)/stats.tsx`, `app/(app)/meals.tsx` (`useAppMode`, `NutritionPlaceholderScreen`), `features/home` (`ModeSwitch`)
- **Public API:** see `index.ts`
- **Depends on:** —
- **Backend:** `be/src/modules/nutrition` (`/athlete/meal-plan/today`, `/athlete/meal-logs`); the switch shows only when `/athlete/home` has `nutrition`
- **Contract:** `nutrition` in `src/api/schemas/athletehome.ts`
