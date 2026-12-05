# auth

The coach's account screens: login, registration, profile and password (Impostazioni › Account).

- **Used by:** `pages/login` (`/login`), `pages/register` (`/register`), `pages/settings` (`/settings`)
- **Public API:** `LoginPage`, `RegisterPage`, `AccountSettings`
- **Depends on:** —
- **Backend:** `be/src/modules/auth` (`/auth/*`)
- **Contract:** `fe/src/api/schemas/auth.ts`
- **Touches also:** the session (`src/auth`: `AuthProvider`, `authStore`, `useAuth`, `RequireAuth`, `authpage.css`) stays app core like `@api`, because the HTTP client refreshes the token through `authStore`; `pages/settings/settingsTabs` (Impostazioni tabs, shared with offers)
