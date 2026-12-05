# analytics

The athlete's "Progressi" tab: KPIs, weekly chart, exercise progressions, session history.

- **Used by:** `app/(app)/stats.tsx`, `home` (`formatKgValue`)
- **Public API:** `ProgressScreen`; `mappers/`: `formatKgValue` (also used by home)
- **Depends on:** —
- **Backend:** `be/src/modules/analytics` (`GET /stats?range=`), `be/src/modules/sessions` (`GET /sessions/history`)
- **Contract:** `src/api/schemas/stats.ts`, `session.ts` (history)
- **Shared code:** `@shared/analytics` (weekly chart, period options, labels), also used by the web
