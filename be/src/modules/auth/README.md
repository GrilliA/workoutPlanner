# auth

Accounts and sessions: register, login, refresh (rotating refresh tokens), logout, profile and password.

- **Used by:** coach web (`fe/src/features/auth`) · athlete mobile (`mobile/src/features/auth`); `clients` (`normalizeEmail`), the coach composition router (`hashPassword` for the client password reset)
- **Public API:** see `index.ts` — `authRouter`, `hashPassword`, `normalizeEmail`
- **Depends on:** —
- **Backend routes:** `/api/auth/register`, `/login`, `/refresh`, `/logout`, `/me` (GET, PATCH), `/password` (`routes.ts`, mounted in `routes/index.ts`)
- **Tables:** `users`, `refreshTokens` (`passwordResetTokens` when the reset by email lands)
- **Contract:** `fe/src/api/schemas/auth.ts`, `mobile/src/api/schemas/auth.ts`
- **Not in the module:** access token signing and checking live in `utils/accessToken.ts`, because `middleware/requireAuth.ts` needs them and every module router loads that middleware: importing the module from the middleware would load `routes.ts` before the middleware exists (CommonJS cycle). The coach's reset of a client password (`POST /coach/clients/:athleteId/reset-password`) still writes `users` and `refreshTokens` from `routes/coach.ts`, as before.
