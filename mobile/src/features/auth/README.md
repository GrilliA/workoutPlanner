# auth

The athlete's account: login, registration, the Account tab (profile, password, coach row, logout) and its sub-screens.

- **Used by:** `app/(auth)/login.tsx`, `app/(auth)/register.tsx`, `app/(app)/settings/index.tsx`, `profile.tsx`, `password.tsx`; `coaching` (`SettingsSubscreen`)
- **Public API:** `LoginScreen`, `RegisterScreen`, `SettingsScreen`, `ProfileScreen`, `PasswordScreen`, `SettingsSubscreen`
- **Depends on:** —
- **Backend:** `be/src/modules/auth` (`/auth/*`)
- **Contract:** `src/api/schemas/auth.ts`
- **Touches also:** the session (`src/auth`: `AuthProvider`, `authStore`, `useAuth`, `CoachBlockScreen`) stays app core, because the HTTP client refreshes the token through `authStore`
