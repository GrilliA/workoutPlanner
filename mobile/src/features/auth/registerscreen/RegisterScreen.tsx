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
import { openPrivacyPolicy } from "../privacyPolicy";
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

export function RegisterScreen() {
  const { register } = useAuth();
  const { t } = useTranslation("auth");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await register({
        email,
        password,
        name: name.trim() || undefined,
      });
      router.replace("/(app)");
    } catch (err) {
      setError(ApiError.messageFrom(err, t("register.failed")));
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
          <BrandLogo size="lg" />
          <AppText style={styles.title}>{t("register.title")}</AppText>
          <Body style={styles.intro}>{t("register.intro")}</Body>
        </View>
        <View style={styles.form}>
          {error ? <ErrorBanner message={error} /> : null}
          <Field
            placeholder={t("register.namePlaceholder")}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />
          <Field
            placeholder={t("fields.email")}
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            autoComplete="email"
          />
          <Field
            placeholder={t("register.passwordPlaceholder")}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
          />
          <PrimaryButton
            label={busy ? t("register.submitting") : t("register.submit")}
            onPress={() => {
              void onSubmit();
            }}
            disabled={busy || !email || password.length < 8}
          />
          <Link href="/(auth)/login" asChild>
            <AppText style={styles.link}>{t("register.toLogin")}</AppText>
          </Link>
          <AppText
            accessibilityRole="link"
            style={styles.link}
            onPress={() => {
              void openPrivacyPolicy();
            }}
          >
            {t("register.privacy")}
          </AppText>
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
