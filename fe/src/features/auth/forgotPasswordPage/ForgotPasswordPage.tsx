import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { ApiError, requestPasswordReset, useMutation } from "@api";
import { BrandLogo } from "@components/brandLogo";
import { Button } from "@components/button";
import { Input } from "@components/input";
import { AuthNotice } from "../authNotice";
import "../authpage.css";

/** Coaches and athletes both land here: athletes from an expired link in their email. */
export function ForgotPasswordPage() {
  const { t } = useTranslation("auth");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const sendLink = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: () => setIsSent(true),
    onError: (err) => setError(ApiError.messageFrom(err, t("forgotPassword.failed"))),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    sendLink.mutate({ email });
  };

  if (isSent) {
    return (
      <AuthNotice
        title={t("forgotPassword.sentTitle")}
        message={t("forgotPassword.sent")}
        linkHref="/login"
        linkLabel={t("forgotPassword.toLogin")}
      />
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <h1 className="auth-tagline">{t("forgotPassword.title")}</h1>
        <p className="auth-support">{t("forgotPassword.support")}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <Input
          id="forgot-password-email"
          label={t("fields.email")}
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <Button variant="primary" type="submit" className="submit" loading={sendLink.isPending}>
          {t("forgotPassword.submit")}
        </Button>

        <p className="footer-link">
          <Link href="/login">{t("forgotPassword.toLogin")}</Link>
        </p>
      </form>
    </main>
  );
}
