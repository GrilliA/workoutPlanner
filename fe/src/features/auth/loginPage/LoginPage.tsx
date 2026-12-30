import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, Redirect } from "wouter";
import { ApiError } from "@api";
import { useAuth } from "../useAuth";
import { BrandLogo } from "@components/brandLogo";
import { Input } from "@components/input";
import { Button } from "@components/button";
import "../authpage.css";

export const LoginPage = () => {
  const { login, status } = useAuth();
  const { t } = useTranslation("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login({ email, password });
    } catch (err) {
      setError(ApiError.messageFrom(err, t("login.failed")));
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "authenticated") {
    return <Redirect to="/today" replace />;
  }

  if (status === "loading") {
    return (
      <main aria-busy="true" aria-live="polite" className="auth-page">
        <div className="auth-brand">
          <BrandLogo size="md" layout="stack" />
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <p className="auth-eyebrow">{t("coachArea")}</p>
        <h1 className="auth-tagline">{t("login.tagline")}</h1>
        <p className="auth-support">{t("login.support")}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <Input
          id="login-email"
          label={t("fields.email")}
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />

        <div className="password">
          <Input
            id="login-password"
            label={t("fields.password")}
            type="password"
            name="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("fields.password")}
            autoComplete="current-password"
            required
          />
          <Link href="/forgot-password" className="forgot">
            {t("login.forgotPassword")}
          </Link>
        </div>

        {error ? <p className="form-error">{error}</p> : null}

        <Button
          variant="primary"
          type="submit"
          className="submit"
          loading={submitting}
        >
          {t("login.submit")}
        </Button>

        <p className="footer-link">
          {t("login.noAccount")} <Link href="/register">{t("login.toRegister")}</Link>
        </p>
      </form>
    </main>
  );
};
