# auth

Accounts and sessions: register, login, refresh (rotating refresh tokens), logout, profile, password and password recovery by email.

- **Used by:** coach web (`fe/src/features/auth`) · athlete mobile (`mobile/src/features/auth`); `clients` (`normalizeEmail`), the coach composition router (`hashPassword` and `replacePassword` for the client password reset)
- **Public API:** see `index.ts` — `authRouter`, `hashPassword`, `replacePassword`, `normalizeEmail`
- **Depends on:** —
- **Backend routes:** `/api/auth/register`, `/login`, `/refresh`, `/logout`, `/me` (GET, PATCH), `/password`, `/forgot-password`, `/reset-password` (`routes.ts`, mounted in `routes/index.ts`)
- **Tables:** `users`, `refreshTokens`, `passwordResetTokens`
- **Contract:** `fe/src/api/schemas/auth.ts`, `mobile/src/api/schemas/auth.ts`; password recovery: `docs/contracts/password-recovery.md`
- **Touches also:** `be/src/utils/mail/` (SMTP config, sending, email layout, shared with `waitlist`)
- **Env:** `RESET_LINK_BASE`, `RESET_TOKEN_EXPIRES_HOURS`, `SMTP_*` (see `be/.env.example`). Without SMTP or `RESET_LINK_BASE` no reset email is sent and the API logs a warning
- **Not in the module:** access token signing and checking live in `utils/accessToken.ts`, because `middleware/requireAuth.ts` needs them and every module router loads that middleware: importing the module from the middleware would load `routes.ts` before the middleware exists (CommonJS cycle). The coach's reset of a client password (`POST /coach/clients/:athleteId/reset-password`) stays in `routes/coach.ts` and writes through `replacePassword`.
- **Lock order:** whoever opens, rotates or closes sessions, or uses reset links, locks the `users` row first (`services/accountPassword.ts`), then touches the tokens. A password change closes every session and uses up the pending links
