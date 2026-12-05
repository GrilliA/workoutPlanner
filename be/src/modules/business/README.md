# business

The coach's money numbers: recurring revenue, expected next 30 days, collected by month, renewals, lost clients.

- **Used by:** coach web (`/business`)
- **Public API:** `coachBusinessRouter`
- **Depends on:** `subscriptions`
- **Backend routes:** `/api/coach/business?range=6m|12m` (mounted by `coachRouter`)
- **Tables:** none of its own; reads the subscription tables
- **Contract:** `fe/src/api/schemas/business.ts`; `docs/contracts/pt-business.md`
