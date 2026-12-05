# analytics

Numbers about training: the athlete's progress (stats, weekly series, exercise progressions, records) and the coach's KPIs and alerts across clients.

- **Used by:** athlete mobile (Progressi), coach web (Analisi, client detail analytics), today (`computeE1RM` for records), athlete home (rolling week)
- **Public API:** see `index.ts` — `statsRouter`, `coachAnalyticsRouter`, `computeE1RM`, `isWithinRollingWindow`, `ROLLING_WINDOW_DAYS`
- **Depends on:** `sessions` (per-session totals), `coaching` (the coach's clients)
- **Backend routes:** `/api/stats` (`routes/stats.ts`); `/api/coach/analytics/overview`, `/api/coach/analytics/clients/:athleteId` (`routes/coachanalytics.ts`, mounted by `coachRouter`)
- **Tables:** none of its own
- **Touches also (reads):** `workoutsessions`, `loggedsets`, `exercises`, `workouts`, `programassignments`
- **Contract:** `fe/src/api/schemas/stats.ts`, `fe/src/api/schemas/coachAnalytics.ts`, `mobile/src/api/schemas/stats.ts`
