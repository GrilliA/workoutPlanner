import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import {
  clearApiCache,
  getAthleteCoach,
  linkAthleteCoach,
  unlinkAthleteCoach,
  type AthleteCoach,
  type AthleteCoaching,
} from "../../../api";
import { ApiError } from "../../../api/client";
import {
  AppText,
  Body,
  DangerButton,
  ErrorBanner,
  Field,
  LoadingBlock,
  Meta,
  PrimaryButton,
} from "../../../components";
import { colors, radii, shadows, spacing } from "../../../theme";
import { CoachingStatusRow } from "../../home";
import { SettingsSubscreen } from "../../auth";

/** Account › Coach: collega con il codice invito o rimuovi il coach. */
export function CoachScreen() {
  const { t } = useTranslation("coaching");
  const [coach, setCoach] = useState<AthleteCoach | null>(null);
  const [coaching, setCoaching] = useState<AthleteCoaching | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviteCode, setInviteCode] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isConfirmingUnlink, setIsConfirmingUnlink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getAthleteCoach()
      .then((response) => {
        if (!cancelled) {
          setCoach(response.coach);
          setCoaching(response.coaching);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(ApiError.messageFrom(err, t("coach.loadFailed")));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // La risposta del collegamento contiene solo il coach: lo stato coaching arriva da GET /athlete/coach.
  const reloadCoach = async () => {
    try {
      const response = await getAthleteCoach();
      setCoach(response.coach);
      setCoaching(response.coaching);
    } catch {
      // Il collegamento è già riuscito: la riga di stato comparirà alla prossima apertura.
    }
  };

  const onLink = async () => {
    setIsBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await linkAthleteCoach(inviteCode);
      clearApiCache();
      setCoach(response.coach);
      setInviteCode("");
      setMessage(t("coach.linked"));
      await reloadCoach();
    } catch (err) {
      setError(ApiError.messageFrom(err, t("coach.linkFailed")));
    } finally {
      setIsBusy(false);
    }
  };

  const onUnlink = async () => {
    setIsBusy(true);
    setError(null);
    setMessage(null);
    try {
      await unlinkAthleteCoach();
      clearApiCache();
      setCoach(null);
      setCoaching(null);
      setIsConfirmingUnlink(false);
      setMessage(t("coach.unlinked"));
    } catch (err) {
      setError(ApiError.messageFrom(err, t("coach.unlinkFailed")));
    } finally {
      setIsBusy(false);
    }
  };

  if (loading) {
    return <LoadingBlock />;
  }

  return (
    <SettingsSubscreen title={t("coach.title")}>
      {error ? <ErrorBanner message={error} /> : null}
      {message ? (
        <AppText tone="accent" variant="label">
          {message}
        </AppText>
      ) : null}

      {coach ? (
        <View style={styles.card}>
          <Meta>{t("coach.yourCoach")}</Meta>
          <AppText tone="heading" style={styles.coachName}>
            {coach.name?.trim() || coach.email}
          </AppText>
          {coach.name ? <Meta>{coach.email}</Meta> : null}
          <View style={styles.coachingStatus}>
            <CoachingStatusRow coaching={coaching} />
          </View>
        </View>
      ) : (
        <>
          <Body>{t("coach.linkIntro")}</Body>
          <Field
            placeholder={t("coach.codePlaceholder")}
            value={inviteCode}
            onChangeText={setInviteCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <PrimaryButton
            label={t("coach.link")}
            onPress={() => {
              void onLink();
            }}
            disabled={isBusy || inviteCode.trim().length < 4}
          />
        </>
      )}

      {coach && !isConfirmingUnlink ? (
        <DangerButton label={t("coach.unlink")} onPress={() => setIsConfirmingUnlink(true)} />
      ) : null}

      {coach && isConfirmingUnlink ? (
        <View style={styles.confirm}>
          <Body>{t("coach.unlinkWarning")}</Body>
          <DangerButton
            label={t("coach.confirmUnlink")}
            onPress={() => {
              void onUnlink();
            }}
            disabled={isBusy}
          />
          <PrimaryButton label={t("coach.cancel")} onPress={() => setIsConfirmingUnlink(false)} />
        </View>
      ) : null}
    </SettingsSubscreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: 2,
    ...shadows.card,
  },
  coachName: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
  },
  coachingStatus: {
    marginTop: spacing.sm,
  },
  confirm: {
    gap: spacing.xs,
  },
});
