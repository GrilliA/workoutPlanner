import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { ApiError, useMutation } from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { toast } from "@components/toast";
import { authStore } from "../authStore";
import { deleteShownAccount } from "./deleteShownAccount";
import "./style.css";

/** Settings › Account: what the coach loses, the password, then a confirmation. */
export function DeleteAccountSection({ email }: { email: string }) {
  const { t } = useTranslation("auth");
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const removeAccount = useMutation({
    mutationFn: deleteShownAccount,
    onSuccess: (outcome) => {
      if (!outcome.isDeleted) {
        setError(t("deleteAccount.otherAccount", { email, signedInEmail: outcome.signedInEmail }));
        return;
      }

      toast.success(t("deleteAccount.deleted"));
      authStore.clear();
      setLocation("/login", { replace: true });
    },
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
    removeAccount.mutate({ shownEmail: email, password });
  };

  return (
    <section className="delete-account-section" aria-labelledby="delete-account-title">
      <h2 id="delete-account-title" className="title">
        {t("deleteAccount.title")}
      </h2>

      <form className="panel" onSubmit={handleSubmit}>
        <p className="note">{t("deleteAccount.coachLoses")}</p>
        <p className="note">{t("deleteAccount.athletesKeep")}</p>

        <Input
          id="delete-account-password"
          label={t("deleteAccount.password")}
          type="password"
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

        <Button variant="secondary" type="submit" loading={removeAccount.isPending}>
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
    </section>
  );
}
