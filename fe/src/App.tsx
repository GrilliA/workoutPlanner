import { Redirect, Router, Route, Switch, useLocation } from "wouter";
import { RequireAuth } from "@features/auth";
import { AppShell } from "@components/appShell";
import { ErrorBoundary } from "@components/errorBoundary";
import RootPage from "@pages/root";
import LoginPage from "@pages/login";
import RegisterPage from "@pages/register";
import DeleteAccountRoute from "@pages/deleteAccount";
import ForgotPasswordPage from "@pages/forgotPassword";
import ResetPasswordPage from "@pages/resetPassword";
import SettingsPage from "@pages/settings";
import OffersSettingsPage from "@pages/settings/offers";
import CoachTodayPage from "@pages/coach/today";
import CoachAnalyticsPage from "@pages/coach/analytics";
import CoachBusinessPage from "@pages/coach/business";
import CoachClientsPage from "@pages/coach/clients";
import NewClientPage from "@pages/coach/clients/new";
import ClientDetailPage from "@pages/coach/clients/detail";
import ClientSubscriptionPage from "@pages/coach/clients/detail/subscription";
import TemplatesPage from "@pages/coach/templates";
import NewTemplatePage from "@pages/coach/templates/new";
import EditTemplatePage from "@pages/coach/templates/edit";
import AssignmentsPage from "@pages/coach/assignments";
import NewAssignmentPage from "@pages/coach/assignments/new";
import EditClientProgramPage from "@pages/coach/programs/edit";
import ViewClientProgramPage from "@pages/coach/programs/view";

// Web is coach-only. Athletes use mobile/. Templates and client programs share the programs module (features/programs/).

function AppRoutes() {
  const [location] = useLocation();

  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      {/* Public: athletes delete their account here without the app (Google Play asks for it). */}
      <Route path="/delete-account" component={DeleteAccountRoute} />
      <Route path="/forgot-password" component={ForgotPasswordPage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/" component={RootPage} />
      <Route>
        <RequireAuth>
          <AppShell>
            <ErrorBoundary key={location}>
              <Switch>
                <Route path="/today" component={CoachTodayPage} />
                {/* Old address of the home page (before R5): bookmarks land on Oggi. */}
                <Route path="/dashboard">
                  <Redirect to="/today" replace />
                </Route>
                <Route path="/analytics" component={CoachAnalyticsPage} />
                <Route path="/business" component={CoachBusinessPage} />
                <Route path="/clients/new" component={NewClientPage} />
                <Route
                  path="/clients/:athleteId/programs/:workoutId/edit"
                  component={EditClientProgramPage}
                />
                <Route
                  path="/clients/:athleteId/programs/:workoutId"
                  component={ViewClientProgramPage}
                />
                <Route path="/clients/:id/subscription" component={ClientSubscriptionPage} />
                <Route path="/clients/:id" component={ClientDetailPage} />
                <Route path="/clients" component={CoachClientsPage} />
                <Route path="/templates/new" component={NewTemplatePage} />
                <Route path="/templates/:id/edit" component={EditTemplatePage} />
                <Route path="/templates" component={TemplatesPage} />
                <Route path="/assignments/new" component={NewAssignmentPage} />
                <Route path="/assignments" component={AssignmentsPage} />
                <Route path="/settings/offers" component={OffersSettingsPage} />
                <Route path="/settings" component={SettingsPage} />
                <Route path="/profile" component={SettingsPage} />
              </Switch>
            </ErrorBoundary>
          </AppShell>
        </RequireAuth>
      </Route>
    </Switch>
  );
}

// Vite BASE_URL is "/" in dev and "/workoutPlanner/" for `vite build --mode pages`.
// Wouter concatenates base + path, so the trailing slash has to come off.
const routerBase = import.meta.env.BASE_URL.replace(/\/$/, "");

function App() {
  return (
    <Router base={routerBase}>
      <AppRoutes />
    </Router>
  );
}

export default App;
