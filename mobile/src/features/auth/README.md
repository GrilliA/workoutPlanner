# auth

Login, register, the password recovery request, the session (tokens in SecureStore, bootstrap, coach block screen) and the Account tab (profile, password, logout, account deletion).

- **Used by:** `app/_layout.tsx` (`AuthProvider`, `CoachBlockScreen`), `app/index.tsx`, `app/(auth)/*`, `app/(app)/_layout.tsx`, `app/(app)/settings/*`, screens that read the user (`useAuth`), `src/api` (`authStore`), `features/coaching` (`SettingsSubscreen`)
- **Public API:** see `index.ts`
- **Depends on:** —
- **Backend:** `be/src/modules/auth` (`/auth/*`); the Account tab also reads `GET /athlete/coach` for the coach row
- **Contract:** `src/api/schemas/auth.ts`
- **Copy:** `locales/{it,en}.json`, namespace `auth` (exported as `authLocales`)
- **Password recovery:** `ForgotPasswordScreen` only asks for the email (`POST /auth/forgot-password`). The link opens the web page `/reset-password`: no deep link into the app
