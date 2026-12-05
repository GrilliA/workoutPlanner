# clients

The coach's client list (table, filters by subscription status) and the shared pieces of the client detail (data hook, tabs).

- **Used by:** `pages/coach/clients` (list and detail), `pages/coach/clients/detail/subscription`, `pages/coach/today` (`formatClientStatus`)
- **Public API:** `ClientTable`, `ClientFilters`, `ClientTabs`, `useClientDetail`, filter helpers, `formatClientStatus`
- **Depends on:** `subscriptions` (`@features/subscriptions/mappers`)
- **Backend:** `be/src/modules/clients` (`GET /coach/clients`); the detail `GET /coach/clients/:id` is in `routes/coach.ts`
- **Contract:** `fe/src/api/schemas/coach.ts` (`coachClientSchema`, `coachClientDetailSchema`)
- **Touches also:** the detail page (`pages/coach/clients/detail/index.tsx`) composes clients with assignments, sessions and analytics, so it stays a page
