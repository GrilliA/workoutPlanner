import { useState } from "react";
import { useTranslation } from "react-i18next";
import { updateProfile } from "../../../api";
import { ApiError } from "../../../api/client";
import { useAuth } from "../useAuth";
import { AppText, ErrorBanner, Field, Meta, PrimaryButton } from "../../../components";
import { SettingsSubscreen } from "../subscreen";

/** Account › Profilo: il nome mostrato al coach e nella Home. */
export function ProfileScreen() {
  const { user, setUser } = useAuth();
  const { t } = useTranslation("auth");
  const [name, setName] = useState(user?.name ?? "");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onSave = async () => {
    setIsBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { user: updated } = await updateProfile({ name: name.trim() || null });
      setUser(updated);
      setMessage(t("profile.saved"));
    } catch (err) {
      setError(ApiError.messageFrom(err, t("profile.failed")));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <SettingsSubscreen title={t("settings.profile")}>
      {error ? <ErrorBanner message={error} /> : null}
      {message ? (
        <AppText tone="accent" variant="label">
          {message}
        </AppText>
      ) : null}
      <Meta>{t("profile.name")}</Meta>
      <Field value={name} onChangeText={setName} autoCapitalize="words" placeholder={t("profile.name")} />
      <Meta>{t("profile.email", { email: user?.email })}</Meta>
      <PrimaryButton
        label={t("profile.save")}
        onPress={() => {
          void onSave();
        }}
        disabled={isBusy}
      />
    </SettingsSubscreen>
  );
}
