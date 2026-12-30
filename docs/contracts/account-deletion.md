# Contract K2: delete account

A coach or an athlete deletes their own account, for good. No migration.

## Endpoint

`DELETE /api/auth/account`, body `{ "password": string }`, `Authorization: Bearer <access token>`.

Same rules as the other `/api/auth` writes: a browser origin outside the CORS list gets 403, and attempts are limited (10 every 15 minutes, counted per account and not per spelling of the path).

| Status | Body | When |
| --- | --- | --- |
| 204 | none; clears the `refresh_token` cookie | the account is gone |
| 400 | `auth.passwordRequired` | `password` missing, empty or not a string |
| 401 | `auth.currentPasswordWrong` | wrong password: the session is still valid, let the user try again |
| 401 | `common.unauthorized` | access token missing, expired or of a deleted account |
| 403 | `common.forbidden` | origin not allowed |
| 429 | `common.tooManyAttempts` | too many attempts, with `Retry-After` |

Error bodies are `{ error, code }`. The two 401s are told apart by `code`: renew the access token only on `common.unauthorized`.
Two requests at once: the first answers 204, the other 204 or 401 `common.unauthorized`. After a lost connection, a retry that answers `common.unauthorized` (also after a failed refresh) can mean the account is already gone.

## What happens

One transaction: any error leaves everything as it was. Every coach link is first removed exactly like a normal unlink (open subscription ended today, assigned program revoked).

| Account | Result |
| --- | --- |
| Coach | User deleted, with templates, offers, invite code, subscriptions and payments. Athletes keep their programs, sessions and sets; the assigned program is no longer active |
| Athlete without subscriptions | User deleted with all their data |
| Anyone with a subscription as an athlete, open or ended, with any coach | Programs, sessions, sets, day swaps, assignments and tokens deleted. The user row stays without name, email or usable password, and the coach keeps the register: subscription, pauses, payments and the notes on payments, as the coach wrote them |

A request still running while the account is deleted writes nothing on the anonymous row: assigning a program answers 404 `Client not found`; creating a program or linking a coach answers 401.

Afterwards: access and refresh tokens answer 401 `common.unauthorized`, and the email can register again as a new account.
The Business numbers of the coach are the same as after unlinking that client.

## Deleted clients in the coach API

The placeholder stored in `users.email` (`deleted:<id>`) never reaches a client. A deleted client is no longer linked, so:

- they are absent from `/coach/clients`, `/coach/today`, `/coach/dashboard` and `/coach/assignments`; `GET /coach/clients/:id` answers 404;
- `/coach/clients/:id/subscription` and `/payments` still answer as for any ex client, and carry no name or email.

If a row with an athlete's name and email ever belongs to a deleted client, it carries **`athleteName: null` and `athleteEmail: ""`**. This fits the current Zod schemas (`string | null` and `string`). Clients read an empty email as "deleted account" and show their own translated label.
