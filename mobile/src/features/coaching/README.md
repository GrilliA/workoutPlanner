# coaching

The athlete's side of the coach link: "Il mio coach" (link with an invite code, coaching status, unlink).

- **Used by:** `app/(app)/settings/coach.tsx`
- **Public API:** `CoachScreen`
- **Depends on:** `auth` (`SettingsSubscreen`), `home` (`CoachingStatusRow`)
- **Backend:** `be/src/modules/coaching` and `routes/athlete.ts` (`GET /athlete/coach`, `POST /athlete/coach/link`, `DELETE /athlete/coach`)
- **Contract:** `src/api/athlete.ts` (`AthleteCoach`), `src/api/schemas/athletehome.ts` (`AthleteCoaching`)
- **Copy:** `locales/{it,en}.json`, namespace `coaching` (exported as `coachingLocales`)
