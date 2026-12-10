# subscriptions

The coach's register on the web: a client's subscription (card, form, payments, pause, end) and the price list (offers).

- **Used by:** `pages/coach/clients/detail/subscription` (the Abbonamento tab composes client header, tabs and these parts), `pages/settings/offers`, `clients`
- **Public API:** `index.ts` (components and `useClientSubscription`); `mappers/index.ts` for pure helpers (`formatSubscriptionStatus`)
- **Depends on:** —
- **Backend:** `be/src/modules/subscriptions`
- **Contract:** `fe/src/api/schemas/subscription.ts`; `docs/contracts/pt-registro.md`
- **Copy:** `locales/{it,en}.json`, namespace `subscriptions` (exported as `subscriptionsLocales`, also from `mappers/` for Node tests of other modules). It also owns the billing period copy of `utils/billingPeriod` and the status label `subscriptionStatusLabel` the clients list uses
