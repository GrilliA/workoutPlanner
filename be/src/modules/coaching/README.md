# coaching

The coach–athlete link: invite codes, linking with a code, unlinking. The base the other coach modules build on.

- **Used by:** `subscriptions`, `clients`, the coach composition router (`routes/coach.ts`), the athlete router (`routes/athlete.ts`), athlete home, analytics
- **Public API:** see `index.ts` — link lookups (`findCoachAthleteLink`, `getCoachAthlete`, `listCoachAthletes`), invite and link/unlink, `setUnlinkSteps`, `lockCoachAthleteLink` (writes on a client), `unlinkEveryoneOfUser`, `hasCoachAthleteLink` and `deleteInviteCodeOfCoach` (account deletion steps)
- **Depends on:** `auth` (`lockActiveUser`)
- **Backend routes:** `/api/coach/invite-code`, `/api/coach/invite-code/rotate`, `DELETE /api/coach/clients/:athleteId` (`routes.ts`, mounted by `coachRouter`). The athlete side (`/api/athlete/coach`, `/api/athlete/coach/link`) stays in `routes/athlete.ts` because its answer includes the subscription status.
- **Errors:** `errors.ts` (`COACHING_ERRORS`, exported): `{ error, code }` bodies, also used by the athlete coach routes in `routes/athlete.ts`. `clientNotFound` and `invalidAthleteId` are about the link: the other coach modules switch to them when they get codes
- **Tables:** `coachathletes`, `coachinvitecodes`
- **Unlink steps:** unlinking locks the link, runs the steps other modules registered (`setUnlinkSteps` in `routes/index.ts`: end the open subscription, revoke the coach's assignments) in the same transaction, then deletes the link. Lock order: link, then subscription. Deleting an account runs the same unlink for every link of the user, inside the deletion transaction.
- **Contract:** coach invite and athlete coach shapes in `fe/src/api/schemas/coach.ts`, `mobile/src/api/athlete.ts`. Screens: `fe/src/features/coaching`, `mobile/src/features/coaching`
