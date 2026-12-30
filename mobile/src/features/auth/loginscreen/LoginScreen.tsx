import { Link, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { ApiError } from "../../../api/client";
import { API_BASE } from "../../../api/config";
import { useAuth } from "../useAuth";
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

export function LoginScreen() {
  const { login } = useAuth();
  const { t } = useTranslation("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);

    try {
      await login({ email, password });
      router.replace("/(app)");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(ApiError.messageFrom(err, err.message));
      } else {
        const detail = err instanceof Error ? err.message : t("login.unknownError");
        setError(t("login.failed", { detail, apiBase: API_BASE }));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <View style={styles.brand}>
          <BrandLogo size="md" />
          <AppText style={styles.title}>{t("login.title")}</AppText>
          <Body style={styles.intro}>{t("login.intro")}</Body>
        </View>
        <View style={styles.form}>
          {error ? <ErrorBanner message={error} /> : null}
          <Field
            placeholder={t("fields.email")}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            autoComplete="email"
          />
          <Field
            placeholder={t("fields.password")}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            autoComplete="password"
          />
          <PrimaryButton
            label={busy ? t("login.submitting") : t("login.submit")}
            onPress={() => {
              void onSubmit();
            }}
            disabled={busy || !email || !password}
          />
          <Link href="/(auth)/forgot-password" asChild>
            <AppText style={styles.link}>{t("login.forgotPassword")}</AppText>
          </Link>
          <Link href="/(auth)/register" asChild>
            <AppText style={styles.link}>{t("login.toRegister")}</AppText>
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
