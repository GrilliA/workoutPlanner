# auth

Accounts and sessions: register, login, refresh (rotating refresh tokens), logout, profile, password and account deletion.

- **Used by:** coach web (`fe/src/features/auth`) · athlete mobile (`mobile/src/features/auth`); `clients` (`normalizeEmail`), the coach composition router (`hashPassword` for the client password reset)
- **Public API:** see `index.ts` — `authRouter`, `hashPassword`, `normalizeEmail`, `lockActiveUser`, `setAccountDeletionSteps`
- **Depends on:** —
- **Backend routes:** `/api/auth/register`, `/login`, `/refresh`, `/logout`, `/me` (GET, PATCH), `/password`, `DELETE /account` (`routes.ts`, mounted in `routes/index.ts`)
- **Tables:** `users`, `refreshTokens`, `passwordResetTokens` (only deleted for now, until the reset by email lands)
- **Account deletion:** `services/accountDeletion.ts`, contract in `docs/contracts/account-deletion.md`. One transaction; the other modules' work is registered in `routes/index.ts` (`setAccountDeletionSteps`). Lock order: coach links by id, then the user. A deadlock or a link created meanwhile starts the transaction again. Whoever has a subscription as an athlete keeps an anonymous row (`utils/deletedAccount.ts`): `requireAuth` compares the token's email with the row, so changing an email must also issue new tokens. A write that adds a new root row to a user (program, link) calls `lockActiveUser` first; a write on a client calls `lockCoachAthleteLink`. **A new table with user data needs a step here** unless its rows go away with the sessions, programs or register already deleted
- **Contract:** `fe/src/api/schemas/auth.ts`, `mobile/src/api/schemas/auth.ts`
- **Not in the module:** access token signing and checking live in `utils/accessToken.ts`, because `middleware/requireAuth.ts` needs them and every module router loads that middleware: importing the module from the middleware would load `routes.ts` before the middleware exists (CommonJS cycle). The coach's reset of a client password (`POST /coach/clients/:athleteId/reset-password`) still writes `users` and `refreshTokens` from `routes/coach.ts`, as before.
