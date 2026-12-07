# Frontend web (`fe/`)

React + Vite. UI copy is **Italian**. Style: functions, immutable data, pure mappers.

A feature (e.g. Oggi) lives **under its page**, not in `components/`. `components/` is shared UI primitives only (`button/`, `input/`, `card/`, `skeleton/`, `appShell/`, `pageHeader/`, `pageError/`, `confirmDialog/`).

Authenticated chrome (`AppShell`) lives once in the router (`App.tsx`), around the inner `Switch` of coach routes. Public routes (`/login`, `/register`, `/`) stay outside. A page `index.tsx` is the feature entry, not a layout wrapper.

```
pages/coach/today/
├── index.tsx              # page entry: render the feature
├── api/
│   └── useCoachToday.ts   # GET + writes; on GET failure throw to ErrorBoundary
├── types.ts
├── mappers/today.ts
├── todayPage/
├── inbox/
├── handledNotice/
└── activityFeed/
```

Thin page entries have no business logic.

### Feature modules (`src/features/`)

Every feature is a module in `src/features/<module>/`, with the same name on mobile and backend. Rules, module list and contracts: [`modules.md`](modules.md).

- `index.ts` is the public API. Outside the module, import only `@features/<module>`, or `@features/<module>/mappers` for pure helpers a mapper or a Node test needs; ESLint (`no-restricted-imports`) fails on any other deep import.
- Inside the module, relative paths as usual.
- Pages in `pages/` stay thin: they read the route and compose modules.

Every feature is now a module: `programs`, `catalog`, `clients`, `subscriptions`, `coaching`, `today`, `business`, `assignments`, `analytics`, `auth`. `src/auth` (session: provider, store, `RequireAuth`) is app core like `@api`, not a module.

## Folders and files

**Component folders** are camelCase, matching the React file: `errorBoundary/ErrorBoundary.tsx`, `appShell/AppShell.tsx`.  
**Non-component folders** stay lowercase: `mappers/`, `primitives/`, `context/`, `schemas/`.  
**Route segments** stay lowercase: `pages/coach/clients/`.  
No kebab-case. No PascalCase folders (`ErrorBoundary/` is wrong). Single-word names stay as they are (`button/`, `card/`, `toast/`).

Existing **page** feature folders (`programbuilder/`, `periodfilter/`, …) still use concatenated lowercase. Leave them until a dedicated rename; do not mix that into unrelated work. (`coachpageheader/` was promoted to the shared `components/pageHeader/`.)

```
activityFeed/
├── ActivityFeed.tsx # only the React file is PascalCase
├── style.css
└── index.tsx        # public API
```

| Kind | Naming | Example |
| --- | --- | --- |
| Component folder | camelCase | `errorBoundary/`, `activityFeed/` |
| Other folder | lowercase | `mappers/`, `primitives/` |
| Component file | PascalCase `.tsx` | `ActivityFeed.tsx` |
| Hook, types, api, mapper | lowercase `.ts` | `useCoachToday.ts` |
| Component CSS | `style.css` | imported only in the `.tsx` |

Identifiers: components/types PascalCase; functions/hooks camelCase; constants `UPPER_SNAKE_CASE`. CSS class names: kebab-case is fine (DOM convention).

Imports **inside** a feature: relative paths (`../types`, `../activityFeed`).  
Imports **from outside**: aliases (`@pages/coach/today`, `@components/button`, `@api`).

Aliases: `@api`, `@api/*`, `@auth`, `@auth/*`, `@components/*`, `@features/*`, `@pages/*`, `@shared/*`, `@utils/*`.

## React / functions

- Pure mappers for data transforms (no I/O, no mutation)
- Thin hooks live under the feature `api/` folder when they add something beyond `useQuery` (`useCoachToday` writes and reload, analytics range, 404 + `setData`). One-resource GET: call `useQuery` in the page. Mapping lives in `mappers/`. Page-level GET failure throws `ApiError` so `ErrorBoundary` shows `PageError` once (other throws stay generic); empty data is for empty success; 404 stays a not-found empty state. Section fetches toast via `useQuery({ throwOnError: false, onError })` and do not take down the page.
- Separate components, not `StatCard.Skeleton = …`
- Compute values derived from props and state during render. For example, `const visibleClients = clients.filter(matchesSelectedStatus)` keeps the filtered list in sync on each render. Put business decisions in pure functions, user-triggered writes in handlers, and synchronization with external systems in effects.
- Fields that always move together = **one state object**, not N `useState`s
- No default `useCallback` / `useMemo`. Use them only when a `memo()` child or a hook dependency array needs a stable identity. A handler passed to `Button`, `onClick`, or any unmemoized component does not. Cheap derived values (query parse, small map) stay inline.

```ts
export function mapRecentActivity(items: CoachDashboardActivityItem[]): ActivityFeedItem[] {
  return items.map((item) => ({
    sessionId: item.sessionId,
    athleteLabel: athleteLabel(item.athleteName, item.athleteEmail),
    // …
  }));
}
```

## CSS

- One `style.css` per component folder, imported only in the `.tsx`
- One root block (`.today-card`); tokens `--bg`, `--accent`, `--surface`, `--border`, `--text`, `--text-h`
- **Token-only in components**: colors, spacing, radii, durations come from `src/styles/tokens.css` via `var(--…)` — no hex/`rgba()`/magic px in shared component CSS; no `var(--x, #fallback)` (tokens are always loaded)
- Mobile-first: viewport queries only for AppShell chrome (`--bp-lg` / `64rem`)
- Feature reflow uses `@container page` on `.page-container` plus `auto-fit` / `minmax`
- A component inside a card can be its own container (`container-type: inline-size`), because `page` does not see the card padding (`setprescriptioneditor`)
- Do not copy `64rem` into feature styles; `var(--bp-*)` cannot be used in `@media` or `@container` conditions
- Page width: `.page-container` / `--wide`, not copied `max-width`s
- Page inset: AppShell `.content` (`--page-padding-*` + `--bottom-nav-offset`); do not pad `.coach-page`
- Shell: sidebar at `64rem` (`--bp-lg`)
- Grids: `auto-fit` / `minmax` / `@container` on the feature

## Design system / Storybook

- Tokens live only in `src/styles/tokens.css` (imported by `index.css`); `layout.css` keeps breakpoints and page shell
- Every shared component has `Component.stories.tsx` next to its `.tsx` (CSF3, Italian copy, `tags: ["autodocs"]`)
- `npm run storybook` / `npm run build-storybook` (Node 22 locally); the preview loads the same CSS entries as the app
- Coach-only patterns shared across coach pages (e.g. `coachCard/`) live in `pages/coach/`, not in `components/`

## API

All requests go through `@api` (`apiRequest` + Zod). Shapes live in `api/schemas/`. No raw `fetch` in components.

GET state lives in `useQuery` (`queryFn({ signal })`, `queryKey` as effect deps — no cache). Unmount and `queryKey` change abort the in-flight request (`apiRequest` forwards `signal` to `fetch`; abort is not a page/toast error). Page GET keeps the default `throwOnError: true` (ErrorBoundary). Section GET sets `throwOnError: false` and toasts in `onError` (`onError` does not run if the query throws). 404-as-empty is handled in that page's `queryFn`. Feature `api/useX.ts` stays only when the GET is more than one call + fallback (`useCoachToday`, analytics range, client detail `setData`).

POST/PATCH/DELETE use `useMutation` (`mutate` / `isPending` / `onSuccess` / `onError` toast). `apiRequest` turns every network, HTTP and response failure into an `ApiError`; anything else thrown in a `queryFn`, a mapper or `onSuccess` is a bug and is not turned into an error message: `useQuery` sends it to the ErrorBoundary, `useMutation` leaves it unhandled. Login/register stay inline form errors. Do not copy `useEffect` + `cancelled` into a new page hook.
