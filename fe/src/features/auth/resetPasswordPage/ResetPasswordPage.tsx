import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, resetPassword, useMutation } from "@api";
import { BrandLogo } from "@components/brandLogo";
import { Button } from "@components/button";
import { Input } from "@components/input";
import { AuthNotice } from "../authNotice";
import { authStore } from "../authStore";
import "../authpage.css";

const MIN_PASSWORD_LENGTH = 8;
const RESET_TOKEN_INVALID_CODE = "auth.resetTokenInvalid";

type ResetStep = "form" | "invalidLink" | "done";

type FormErrors = {
  newPassword?: string;
  confirmPassword?: string;
  request?: string;
};

const readTokenFromUrl = (): string =>
  new URLSearchParams(window.location.search).get("token") ?? "";

/** The page behind the emailed link, for coaches and athletes. */
export function ResetPasswordPage() {
  const { t } = useTranslation("auth");
  const [token] = useState(readTokenFromUrl);
  const [step, setStep] = useState<ResetStep>(token === "" ? "invalidLink" : "form");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  // The token is a secret: keep it out of the address bar, the history and shared screenshots.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  const savePassword = useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      // The server revoked every session: a coach still signed in here must see the login.
      authStore.clear();
      setStep("done");
    },
    onError: (err) => {
      if (err.code === RESET_TOKEN_INVALID_CODE) {
        setStep("invalidLink");
        return;
      }

      setErrors({ request: ApiError.messageFrom(err, t("resetPassword.failed")) });
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrors({ newPassword: t("account.passwordTooShort") });
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrors({ confirmPassword: t("account.passwordsDiffer") });
      return;
    }

    setErrors({});
    savePassword.mutate({ token, newPassword });
  };

  if (step === "invalidLink") {
    return (
      <AuthNotice
        title={t("resetPassword.invalidLinkTitle")}
        message={t("resetPassword.invalidLink")}
        linkHref="/forgot-password"
        linkLabel={t("resetPassword.requestNewLink")}
      />
    );
  }

  if (step === "done") {
    return (
      <AuthNotice
        title={t("resetPassword.doneTitle")}
        message={t("resetPassword.done")}
        linkHref="/login"
        linkLabel={t("resetPassword.toLogin")}
      />
    );
  }

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <h1 className="auth-tagline">{t("resetPassword.title")}</h1>
        <p className="auth-support">{t("resetPassword.support")}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <Input
          id="reset-password-new"
          label={t("account.newPassword")}
          type="password"
          name="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          autoComplete="new-password"
          error={errors.newPassword}
          required
        />

        <Input
          id="reset-password-confirm"
          label={t("account.confirmPassword")}
          type="password"
          name="confirm-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          error={errors.confirmPassword}
          required
        />

        {errors.request ? (
          <p className="form-error" role="alert">
            {errors.request}
          </p>
        ) : null}

        <Button variant="primary" type="submit" className="submit" loading={savePassword.isPending}>
          {t("account.savePassword")}
        </Button>
      </form>
    </main>
  );
}
