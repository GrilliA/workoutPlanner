# sessions

The live workout session: one set at a time, rest timer (notification, Live Activity), end-of-session celebration, the offline log and its sync.

- **Used by:** `app/session/[sessionId].tsx`, `app/session/complete.tsx`, `app/_layout.tsx` (sync, notification routing), `app/(app)/index.tsx` (`OfflineSessionBanner`), `app/(app)/settings/delete-account.tsx` (`forgetOfflineSessions`)
- **Public API:** see `index.ts` (session screen pieces, log defaults, offline log and store, session bundle, `CelebrationView`)
- **Depends on:** `programs` (exercise name helpers), `catalog` (`ExerciseMediaFlip`)
- **Backend:** `be/src/modules/sessions` (`/workouts/:id/sessions`, `/sessions/*`)
- **Tables:** `workoutsessions`, `loggedsets`
- **Contract:** `src/api/schemas/session.ts`
- **Touches also:** `modules/rest-timer-notification` (native Android countdown); files under `Documents/session/<userId>/`
