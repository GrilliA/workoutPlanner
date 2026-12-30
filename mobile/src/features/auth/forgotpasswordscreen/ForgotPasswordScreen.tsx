import { Link } from "expo-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { requestPasswordReset } from "../../../api";
import { ApiError } from "../../../api/client";
import {
  AppText,
  Body,
  BrandLogo,
  ErrorBanner,
  Field,
  PrimaryButton,
  Screen,
} from "../../../components";
import { colors, spacing } from "../../../theme";

/** Asks for the emailed link; the new password is chosen on the web page it opens. */
export function ForgotPasswordScreen() {
  const { t } = useTranslation("auth");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setIsBusy(true);
    try {
      await requestPasswordReset({ email });
      setIsSent(true);
      AccessibilityInfo.announceForAccessibility(t("forgotPassword.sent"));
    } catch (err) {
      setError(ApiError.messageFrom(err, t("forgotPassword.failed")));
    } finally {
      setIsBusy(false);
    }
  };

  const title = isSent ? t("forgotPassword.sentTitle") : t("forgotPassword.title");
  const intro = isSent ? t("forgotPassword.sent") : t("forgotPassword.intro");

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <View style={styles.brand}>
          <BrandLogo size="md" />
          <AppText style={styles.title}>{title}</AppText>
          <Body style={styles.intro}>{intro}</Body>
        </View>
        <View style={styles.form}>
          {error ? <ErrorBanner message={error} /> : null}
          {isSent ? null : (
            <>
              <Field
                placeholder={t("fields.email")}
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                autoComplete="email"
              />
              <PrimaryButton
                label={isBusy ? t("forgotPassword.submitting") : t("forgotPassword.submit")}
                onPress={() => {
                  void onSubmit();
                }}
                disabled={isBusy || email.trim() === ""}
              />
            </>
          )}
          <Link href="/(auth)/login" replace asChild>
            <AppText style={styles.link}>{t("forgotPassword.toLogin")}</AppText>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, justifyContent: "center" },
  brand: {
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    color: colors.textHeading,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  intro: {
    textAlign: "center",
    maxWidth: 300,
  },
  form: { marginTop: spacing.md },
  link: {
    color: colors.accentText,
    textAlign: "center",
    paddingVertical: spacing.md,
    fontWeight: "700",
  },
});
