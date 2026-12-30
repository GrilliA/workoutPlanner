import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Redirect } from "wouter";
import { BrandLogo } from "@components/brandLogo";
import { Button } from "@components/button";
import { useAuth } from "./useAuth";
import "./authpage.css";

type RequireAuthProps = {
  children: ReactNode;
};

export function RequireAuth({ children }: RequireAuthProps) {
  const { status, user, retryBootstrap, logout } = useAuth();
  const { t } = useTranslation("auth");

  if (status === "loading") {
    return (
      <main aria-busy="true" aria-live="polite" className="auth-page">
        <div className="auth-brand">
          <BrandLogo size="md" layout="stack" />
          <p className="auth-support">{t("session.checking")}</p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main role="alert" className="auth-page">
        <div className="auth-brand">
          <BrandLogo size="md" layout="stack" />
          <p className="auth-tagline">{t("session.checkFailed")}</p>
        </div>
        <div className="form">
          <Button variant="primary" type="button" onClick={retryBootstrap}>
            {t("retry", { ns: "common" })}
          </Button>
        </div>
      </main>
    );
  }

  if (status === "anonymous") {
    return <Redirect to="/login" replace />;
  }

  if (user?.role === "athlete") {
    return (
      <main className="auth-page" role="status">
        <div className="auth-brand">
          <BrandLogo size="lg" layout="stack" />
          <p className="auth-eyebrow">{t("athleteBlock.eyebrow")}</p>
          <h1 className="auth-tagline">{t("athleteBlock.title")}</h1>
          <p className="auth-support">{t("athleteBlock.support")}</p>
        </div>
        <div className="form">
          <Button
            variant="primary"
            type="button"
            className="submit"
            onClick={() => {
              // Signed out, the status turns anonymous and the redirect above sends to /login.
              void logout();
            }}
          >
            {t("athleteBlock.signOut")}
          </Button>
        </div>
      </main>
    );
  }

  return children;
}
