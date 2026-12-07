# auth

Accounts and sessions: register, login, access and refresh tokens (cookie on the web, body on mobile), logout, profile, password.

- **Used by:** coach web and athlete mobile (login, register, profile, password), `middleware/requireAuth` (`verifyAccessToken`), the coach composition router (`hashPassword` for reset password), `clients` (`normalizeEmail`)
- **Public API:** see `index.ts` — `authRouter`, `verifyAccessToken`, `hashPassword`, `normalizeEmail`
- **Depends on:** —
- **Backend routes:** `/api/auth/register`, `/login`, `/refresh`, `/logout`, `/me`, `/password` (`routes.ts`)
- **Tables:** `users`, `refreshTokens`, `passwordResetTokens`
- **Contract:** `fe/src/api/schemas/auth.ts`, `mobile/src/api/schemas/auth.ts`
- **Touches also:** `middleware/requireAuth.ts` imports this index while `routes.ts` uses `requireAuth`: a loop between files, not modules, safe because the import is used only when a request comes in
