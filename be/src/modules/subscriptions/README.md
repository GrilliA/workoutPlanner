# subscriptions

The coach's register: offers, client subscriptions, payments, pauses; the coaching status the athlete sees.

- **Used by:** coach web (client detail › Abbonamento, Impostazioni › Offerte), `clients` (status in the list), athlete home and "il mio coach" (via `athleteCoachingFrom`), business, today
- **Public API:** see `index.ts` — router, `subscriptionState` and date helpers, `loadSubscriptionDetail`, `endOpenSubscription` (unlink step), `athleteHasSubscriptions` and `deleteRegisterOfCoach` (account deletion steps), `athleteCoachingFrom`, `findClientAthleteId`
- **Depends on:** `coaching` (link checks)
- **Backend routes:** `/api/coach/offers*`, `/api/coach/clients/:athleteId/subscription`, `…/payments*`, `…/pause` (`routes.ts`, mounted by `coachRouter`)
- **Errors:** `errors.ts`: `SUBSCRIPTIONS_ERRORS` (fixed messages) and `SUBSCRIPTION_VALIDATION_CODES` (messages the validators build with a field or a limit). Every failure carries `{ error, code }`; the client lookups answer with `COACHING_ERRORS.clientNotFound` / `invalidAthleteId`
- **Tables:** `clientsubscriptions`, `subscriptionpayments`, `subscriptionpauses`, `coachoffers`
- **Touches also (reads):** `coachathletes`, locked `for share` before a subscription write (same lock order as unlink)
- **Contract:** `fe/src/api/schemas/subscription.ts`; contract in `docs/contracts/pt-registro.md`
