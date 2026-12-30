import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, useMutation } from "@api";
import { BrandLogo } from "@components/brandLogo";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { useAuth } from "../useAuth";
import { deleteAccountWithLogin } from "./deleteAccountWithLogin";
import "../authpage.css";

/** The form is gone, and the focus with it: the heading takes it, so screen readers read the outcome. */
function AccountDeleted() {
  const { t } = useTranslation("auth");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <h1 ref={headingRef} tabIndex={-1} className="auth-tagline">
          {t("deleteAccount.deleted")}
        </h1>
        <p className="auth-support">{t("deleteAccountPage.doneSupport")}</p>
      </div>
    </main>
  );
}

/** `/delete-account`, public: coaches and athletes delete their account with email and password. */
export function DeleteAccountPage() {
  const { status } = useAuth();
  const { t } = useTranslation("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  const removeAccount = useMutation({
    mutationFn: deleteAccountWithLogin,
    onSuccess: () => setIsDeleted(true),
    onError: (err) => {
      setError(ApiError.messageFrom(err, t("deleteAccount.failed")));
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsConfirmOpen(true);
  };

  const handleConfirm = () => {
    setIsConfirmOpen(false);
    removeAccount.mutate({ email, password });
  };

  if (isDeleted) {
    return <AccountDeleted />;
  }

  // The session check at page load renews the same cookie the sign-in below sets: wait for it.
  const isCheckingSession = status === "loading";

  return (
    <main className="auth-page">
      <div className="auth-brand">
        <BrandLogo size="lg" layout="stack" />
        <h1 className="auth-tagline">{t("deleteAccountPage.title")}</h1>
        <p className="auth-support">{t("deleteAccountPage.support")}</p>
      </div>

      <form className="form" onSubmit={handleSubmit}>
        <p className="form-note">{t("deleteAccountPage.athleteLoses")}</p>
        <p className="form-note">{t("deleteAccountPage.coachLoses")}</p>

        <Input
          id="delete-account-email"
          label={t("fields.email")}
          type="email"
          name="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        <Input
          id="delete-account-password"
          label={t("fields.password")}
          type="password"
          name="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          variant="primary"
          type="submit"
          className="submit"
          disabled={isCheckingSession}
          loading={removeAccount.isPending}
        >
          {t("deleteAccount.submit")}
        </Button>
      </form>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={t("deleteAccount.confirmTitle")}
        message={t("deleteAccount.confirmMessage", { email })}
        confirmLabel={t("deleteAccount.confirm")}
        cancelLabel={t("deleteAccount.cancel")}
        onConfirm={handleConfirm}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </main>
  );
}
