# coaching

The coach–athlete link on the web: the invite code page ("Invita cliente").

- **Used by:** `pages/coach/clients/new`
- **Public API:** `InviteClientPage`
- **Depends on:** —
- **Backend:** `be/src/modules/coaching` (`/coach/invite-code`, unlink `DELETE /coach/clients/:id`, called from the client detail page)
- **Contract:** `fe/src/api/schemas/coach.ts` (`CoachInviteCode`)
- **Copy:** `locales/{it,en}.json`, namespace `coaching` (exported as `coachingLocales`)
