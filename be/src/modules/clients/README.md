# clients

The coach's clients as a list with status: subscription, last session, training frequency, churn risk. Today reads the same snapshots.

- **Used by:** coach web (Clienti), `routes/coachtoday.ts` (Oggi)
- **Public API:** `clientsRouter`, `loadCoachClientSnapshots`, `churnRisk` and helpers, `validateResetPasswordInput`
- **Depends on:** `coaching`, `subscriptions`, `auth` (`normalizeEmail`)
- **Backend routes:** `GET /api/coach/clients`, `POST /api/coach/clients` (410) (`routes.ts`, mounted by `coachRouter`). Client detail, reset password and client programs stay in `routes/coach.ts`: they combine clients with assignments, sessions and auth.
- **Tables:** none of its own; reads `coachathletes`, `clientsubscriptions`, `subscriptionpauses`, `workoutsessions`, `programassignments`, `workoutdays` in its snapshot queries
- **Contract:** `fe/src/api/schemas/coach.ts` (`coachClientSchema`); contract in `docs/contracts/pt-clienti.md`
