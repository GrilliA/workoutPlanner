import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { deleteAccount } from "../../../api";
import { ApiError } from "../../../api/client";
import { AppText, DangerButton, ErrorBanner, Field } from "../../../components";
import { authStore } from "../authStore";
import { SettingsSubscreen } from "../subscreen";
import { useAuth } from "../useAuth";

type DeleteAccountScreenProps = {
  /** Cleans what other modules keep on the phone for this user. */
  onDeleted: (userId: number) => void;
};

/** Account › Elimina account: cosa si perde, la password, poi la conferma. */
export function DeleteAccountScreen({ onDeleted }: DeleteAccountScreenProps) {
  const { user } = useAuth();
  const { t } = useTranslation("auth");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return null;
  }

  const onConfirm = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await deleteAccount({ password });
    } catch (err) {
      setError(ApiError.messageFrom(err, t("deleteAccount.failed")));
      setIsBusy(false);
      return;
    }

    onDeleted(user.id);
    authStore.clear();
    router.replace("/(auth)/login");
    Alert.alert(t("deleteAccount.deleted"), t("deleteAccount.deletedMessage"));
  };

  const askConfirmation = () => {
    Alert.alert(t("deleteAccount.confirmTitle"), t("deleteAccount.confirmMessage"), [
      { text: t("deleteAccount.cancel"), style: "cancel" },
      {
        text: t("deleteAccount.confirm"),
        style: "destructive",
        onPress: () => {
          void onConfirm();
        },
      },
    ]);
  };

  const submitLabel = isBusy ? t("deleteAccount.submitting") : t("deleteAccount.submit");

  return (
    <SettingsSubscreen title={t("settings.deleteAccount")}>
      {error ? <ErrorBanner message={error} /> : null}
      <AppText>{t("deleteAccount.youLose")}</AppText>
      <AppText>{t("deleteAccount.coachKeeps")}</AppText>
      <Field
        placeholder={t("deleteAccount.password")}
        accessibilityLabel={t("deleteAccount.password")}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <DangerButton
        label={submitLabel}
        onPress={askConfirmation}
        disabled={isBusy || password === ""}
      />
    </SettingsSubscreen>
  );
}
