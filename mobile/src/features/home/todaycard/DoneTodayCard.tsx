import { StyleSheet, View } from "react-native";
import { AppText, Body, Button } from "../../../components";
import { colors, radii, shadows, spacing } from "../../../theme";

type DoneTodayCardProps = {
  workoutName: string;
  /** "Prossimo allenamento: venerdì · Pull", se c'è nei prossimi 7 giorni. */
  nextWorkoutLabel: string | null;
  onReview: () => void;
  onTrainAgain: () => void;
};

/** L'allenamento di oggi è già fatto: si rivede, oppure se ne fa un altro. */
export function DoneTodayCard({
  workoutName,
  nextWorkoutLabel,
  onReview,
  onTrainAgain,
}: DoneTodayCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.text}>
        <AppText tone="accent" style={styles.eyebrow}>
          Fatto oggi
        </AppText>
        <AppText tone="heading" style={styles.title} numberOfLines={2}>
          {workoutName}
        </AppText>
        {nextWorkoutLabel ? <Body>{nextWorkoutLabel}</Body> : null}
      </View>
      <Button variant="soft" label="Rivedi allenamento" onPress={onReview} />
      <Button variant="ghost" label="Allenati ancora" onPress={onTrainAgain} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  text: {
    gap: 2,
    marginBottom: spacing.xs,
  },
  eyebrow: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
});
