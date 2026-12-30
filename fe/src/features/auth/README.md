# auth

Login, register, the session (access token, refresh, bootstrap) and the coach's account settings (name, password, logout, account deletion).

- **Used by:** `main.tsx` (`AuthProvider`), `App.tsx` (`RequireAuth`), `pages/root`, `pages/login`, `pages/register`, `pages/deleteAccount` (public page `/delete-account`, athletes too), `pages/settings` (`AccountSettings`), `components/appShell` (`useAuth`), `@api` client (`authStore`), `utils/displayName` (`AuthUser`)
- **Public API:** see `index.ts` — `AuthProvider`, `useAuth`, `AuthContext` (stories), `RequireAuth`, `authStore`, `RootPage`, `LoginPage`, `RegisterPage`, `AccountSettings`, `DeleteAccountPage`, types
- **Depends on:** —
- **Backend:** `be/src/modules/auth` (`/auth/register`, `/login`, `/refresh`, `/logout`, `/me`, `/password`, `/account`)
- **Contract:** `fe/src/api/schemas/auth.ts`
- **Copy:** `locales/{it,en}.json`, namespace `auth` (exported as `authLocales`)
- **Touches also:** `AccountSettings` takes the settings tabs from `pages/settings` as `tabs`, so the module does not import the page
