# coaching

The athlete's side of the coach link: "Il mio coach" (link with an invite code, unlink, coaching status) and the coaching status row.

- **Used by:** `app/(app)/settings/coach.tsx`; `home` (`CoachingStatusRow`)
- **Public API:** `CoachScreen`, `CoachingStatusRow`
- **Depends on:** `auth` (`SettingsSubscreen`)
- **Backend:** `be/src/modules/coaching` (`/athlete/coach/link`, `DELETE /athlete/coach`), `be/src/modules/home` (`GET /athlete/coach` with the coaching status)
- **Contract:** `src/api/athlete.ts` (`athleteCoachResponseSchema`), `src/api/schemas/athletehome.ts` (coaching status)
