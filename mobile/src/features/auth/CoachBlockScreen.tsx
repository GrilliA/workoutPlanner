import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { AppText, BrandLogo, PrimaryButton, Screen } from "../../components";
import { colors, spacing } from "../../theme";
import { useAuth } from "./useAuth";

/** Blocks coach accounts — mobile is athlete-only. */
export function CoachBlockScreen() {
  const { logout } = useAuth();
  const { t } = useTranslation("auth");

  const onLogout = () => {
    void logout().then(() => {
      router.replace("/(auth)/login");
    });
  };

  return (
    <Screen>
      <View style={styles.content}>
        <BrandLogo size="lg" />
        <AppText style={styles.eyebrow}>{t("coachBlock.eyebrow")}</AppText>
        <AppText style={styles.title}>{t("coachBlock.title")}</AppText>
        <AppText style={styles.support}>{t("coachBlock.support")}</AppText>
        <PrimaryButton label={t("coachBlock.signOut")} onPress={onLogout} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },
  eyebrow: {
    color: colors.accentText,
    fontSize: 14,
    fontWeight: "700",
    marginTop: spacing.md,
  },
  title: {
    color: colors.textHeading,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    textAlign: "center",
    marginTop: spacing.xs,
  },
  support: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    maxWidth: 320,
  },
});
