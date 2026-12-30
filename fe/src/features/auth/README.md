# auth

Login, register, password recovery (request the link, choose a new password), the session (access token, refresh, bootstrap) and the coach's account settings (name, password, logout, account deletion).

- **Used by:** `main.tsx` (`AuthProvider`), `App.tsx` (`RequireAuth`), `pages/root`, `pages/login`, `pages/register`, `pages/forgotPassword`, `pages/resetPassword`, `pages/deleteAccount` (public page `/delete-account`, athletes too), `pages/settings` (`AccountSettings`), `components/appShell` (`useAuth`), `@api` client (`authStore`), `utils/displayName` (`AuthUser`)
- **Public API:** see `index.ts` — `AuthProvider`, `useAuth`, `AuthContext` (stories), `RequireAuth`, `authStore`, `RootPage`, `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `AccountSettings`, `DeleteAccountPage`, types
- **Depends on:** —
- **Backend:** `be/src/modules/auth` (`/auth/register`, `/login`, `/refresh`, `/logout`, `/me`, `/password`, `/forgot-password`, `/reset-password`, `/account`)
- **Contract:** `fe/src/api/schemas/auth.ts`
- **Copy:** `locales/{it,en}.json`, namespace `auth` (exported as `authLocales`)
- **Touches also:** `AccountSettings` takes the settings tabs from `pages/settings` as `tabs`, so the module does not import the page
- **Password recovery:** `/forgot-password` and `/reset-password?token=` are public and serve coaches and athletes: the emailed link always opens the web page. The reset page reads the token once and removes it from the URL, so a reload shows "Link non valido"
