# Contract: password recovery

Two public routes under `/api/auth`, for coaches and athletes. Both check the request origin (403 `common.forbidden`) and the auth rate limit (429 `common.tooManyAttempts`, 10 attempts per 15 minutes for each route, IP and `email` in the body; `/reset-password` has no email, so there the limit is per IP). They set no cookie. Error bodies are `{ error, code }`.

| Route | Body | Success | Errors |
| --- | --- | --- | --- |
| `POST /forgot-password` | `{ email }` | 204 | 400 `auth.invalidEmail` |
| `POST /reset-password` | `{ token, newPassword }` | 204, no login | 400 `auth.passwordTooShort` (checked first), 400 `auth.resetTokenInvalid` |

## Rules

- `/forgot-password` answers 204 for every well-formed email, before it looks the account up. The clients show one message whether the account exists or not.
- One email per account per minute. A request inside that minute is ignored: same 204, no email.
- The link is `RESET_LINK_BASE?token=…`. It works once and expires after `RESET_TOKEN_EXPIRES_HOURS` (default 1). The database keeps only the token's hash.
- `auth.resetTokenInvalid` covers a missing, unknown, expired and used token: the client cannot tell them apart.
- A reset uses up the account's other links and revokes all its refresh tokens. Access tokens already issued last until they expire (`JWT_ACCESS_EXPIRES`).
- Changing the password while signed in, and the coach's reset of a client's password, also use up the pending links and revoke the refresh tokens.
- Without SMTP or a valid (`http` or `https`) `RESET_LINK_BASE` no email is sent. The API logs a warning without email, link or token.

## Clients

- Web: `/forgot-password` and `/reset-password?token=…`, both outside the login.
- Mobile: only the request screen. The link opens the web page.
