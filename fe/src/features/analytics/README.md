# analytics

The coach's numbers: Analisi page (KPIs, weekly chart, alerts by client) and the analytics section of the client detail.

- **Used by:** `pages/coach/analytics` (`/analytics`), `pages/coach/clients/detail` (`ClientAnalyticsSection`)
- **Public API:** `AnalyticsPage`, `ClientAnalyticsSection`
- **Depends on:** —
- **Touches also:** `pages/coach/style.css` (coach page layout)
- **Backend:** `be/src/modules/analytics` (`/coach/analytics/overview?range=`, `/coach/analytics/clients/:athleteId?range=`)
- **Contract:** `fe/src/api/schemas/coachAnalytics.ts`, `stats.ts`
- **Shared code:** `@shared/analytics` (weekly chart, period options, labels), also used by mobile
