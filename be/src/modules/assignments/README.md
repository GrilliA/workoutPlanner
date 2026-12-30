# assignments

A program assigned by a coach to a client: dates, status (upcoming, active, expired, revoked), the athlete's active program, seen badge; the programs of a client the coach may edit.

- **Used by:** coach web (Schede assegnate, client programs), athlete mobile (Schede tab), athlete home, sessions, today, the coach composition router (dashboard, client detail)
- **Public API:** see `index.ts` — routers, `getActiveAssignmentForAthlete`, coach listings, `revokeCoachAssignments` (unlink step), `deleteAssignmentsOfUser` (account deletion step), `daysUntilExpiry`
- **Depends on:** `programs` (saving the assigned program), `coaching` (coach–client link)
- **Backend routes:** `/api/assignments/active*`, `/api/assignments/:id/revoke` (athlete); `/api/coach/assignments*`, `/api/coach/clients/:athleteId/programs/:workoutId` (`routes/coachassignments.ts`, mounted by `coachRouter`)
- **Tables:** `programassignments`
- **Touches also (writes):** `workouts.isActive` of the assigned program, through the programs tables; (reads) `coachathletes`, `workoutsessions` in the coach listings
- **Contract:** `fe/src/api/schemas/coach.ts` (`coachAssignmentSchema`), `mobile/src/api/schemas/assignment.ts`
