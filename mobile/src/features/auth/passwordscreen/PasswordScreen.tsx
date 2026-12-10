import { useState } from "react";
import { useTranslation } from "react-i18next";
import { changePassword } from "../../../api";
import { ApiError } from "../../../api/client";
import { AppText, ErrorBanner, Field, Meta, PrimaryButton } from "../../../components";
import { SettingsSubscreen } from "../subscreen";

const MIN_PASSWORD_LENGTH = 8;

/** Account › Password: attuale + nuova (almeno 8 caratteri). */
export function PasswordScreen() {
  const { t } = useTranslation("auth");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isReady = currentPassword !== "" && newPassword.length >= MIN_PASSWORD_LENGTH;

  const onSave = async () => {
    setIsBusy(true);
    setError(null);
    setMessage(null);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setMessage(t("password.saved"));
    } catch (err) {
      setError(ApiError.messageFrom(err, t("password.failed")));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <SettingsSubscreen title={t("settings.password")}>
      {error ? <ErrorBanner message={error} /> : null}
      {message ? (
        <AppText tone="accent" variant="label">
          {message}
        </AppText>
      ) : null}
      <Field
        placeholder={t("password.current")}
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
      />
      <Field
        placeholder={t("password.new")}
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
      />
      <Meta>{t("password.minLength", { count: MIN_PASSWORD_LENGTH })}</Meta>
      <PrimaryButton
        label={t("password.save")}
        onPress={() => {
          void onSave();
        }}
        disabled={isBusy || !isReady}
      />
    </SettingsSubscreen>
  );
}
