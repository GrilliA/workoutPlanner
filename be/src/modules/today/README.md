# today

The coach's home "Oggi": one row per client to follow (severity, churn risk, alerts), recent activity, "Gestito".

- **Used by:** coach web (`/today`)
- **Public API:** `coachTodayRouter`
- **Depends on:** `clients` (snapshots, churn risk), `subscriptions` (`findClientAthleteId`), `assignments` (recent activity), `analytics` (`computeE1RM` for personal records)
- **Backend routes:** `/api/coach/today`, `/api/coach/today/:athleteId/handled` (mounted by `coachRouter`)
- **Tables:** `coachinboxhandled`
- **Touches also (reads):** `coachathletes`, `workoutsessions`, `loggedsets` for personal records
- **Contract:** `fe/src/api/schemas/coach.ts`; `docs/contracts/pt-oggi.md`
