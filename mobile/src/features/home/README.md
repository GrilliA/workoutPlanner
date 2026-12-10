# home

The athlete's Home tab: today's workout (or rest day), the week strip, change workout, the upcoming coach program, recent sessions and the coaching status row.

- **Used by:** `app/(app)/index.tsx` (`HomeScreen`), `features/coaching` (`CoachingStatusRow` in "Il mio coach"), `features/analytics` and `app/workout/[workoutId].tsx` (pure helpers from `mappers/`)
- **Public API:** see `index.ts` (`HomeScreen`, `CoachingStatusRow`); `mappers/index.ts` (`formatKgValue`, `formatLongDate`)
- **Depends on:** `nutrition` (`ModeSwitch`, `useAppMode` in the Home header)
- **Backend:** `be/src/modules/home` (`GET /athlete/home`); starting or abandoning a session goes through `be/src/modules/sessions`
- **Tables:** none
- **Contract:** `src/api/schemas/athletehome.ts`
