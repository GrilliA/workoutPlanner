import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, Redirect } from "wouter";
import { ApiError } from "@api";
import { useAuth } from "../useAuth";
import { BrandLogo } from "@components/brandLogo";
import { Input } from "@components/input";
import { Button } from "@components/button";
import "../authpage.css";

export const RegisterPage = () => {
  const { register, status } = useAuth();
  const { t } = useTranslation("auth");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await register({
        email,
        password,
        name: name.trim() || undefined,
      });
    } catch (err) {
      setError(ApiError.messageFrom(err, t("register.failed")));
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
        <h1 className="auth-tagline">{t("register.tagline")}</h1>
        <p className="auth-support">{t("register.support")}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <Input
          id="register-name"
          label={t("fields.name")}
          type="text"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("fields.namePlaceholder")}
          autoComplete="name"
        />

        <Input
          id="register-email"
          label={t("fields.email")}
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />

        <Input
          id="register-password"
          label={t("fields.password")}
          type="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={t("register.passwordPlaceholder")}
          autoComplete="new-password"
          minLength={8}
          required
        />

        {error ? <p className="form-error">{error}</p> : null}

        <Button
          variant="primary"
          type="submit"
          className="submit"
          loading={submitting}
        >
          {t("register.submit")}
        </Button>

        <p className="footer-link">
          {t("register.hasAccount")} <Link href="/login">{t("register.toLogin")}</Link>
        </p>
        <p className="footer-link">
          <a href="https://grillia.github.io/workoutPlanner/landing/privacy/" target="_blank" rel="noreferrer">
            {t("register.privacy")}
          </a>
        </p>
      </form>
    </main>
  );
};
