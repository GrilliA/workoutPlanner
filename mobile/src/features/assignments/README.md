# assignments

The athlete's "Schede" tab: programs in use (the coach's active assignment, with its badge and revoke) and the athlete's own programs.

- **Used by:** `app/(app)/workouts.tsx`
- **Public API:** `WorkoutsScreen`
- **Depends on:** — (opens `programs` screens by route)
- **Backend:** `be/src/modules/assignments` (`/assignments/active*`), `be/src/modules/programs` (`GET /workouts`), athlete home (`/athlete/home`)
- **Contract:** `src/api/schemas/assignment.ts`, `athletehome.ts`
