# home

The athlete's Home tab: today's card (or rest day), the week strip, "Cambia allenamento", recent sessions, the coach program that starts later, the coaching status.

- **Used by:** `app/(app)/index.tsx`; `CoachingStatusRow` also on Account › Coach (`features/settings`), `formatLongDate` on the coach program screen (`app/workout/[workoutId].tsx`)
- **Public API:** `HomeScreen`, `CoachingStatusRow`, `formatLongDate`
- **Depends on:** `analytics` (`formatKgValue`, from `analytics/mappers`)
- **Backend:** `be/src/modules/home` (`GET /athlete/home`), `be/src/modules/sessions` (start, abandon)
- **Contract:** `src/api/schemas/athletehome.ts`
- **Touches also:** the week strip and "Cambia allenamento" show `schedule` data that comes inside `/athlete/home` (there is no mobile `schedule` module)
