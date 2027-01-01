import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Meta } from "../../components";
import { colors, shadows, spacing } from "../../theme";
import { ExerciseMediaFlip } from "../catalog";
import { exerciseHeading } from "./exerciseDisplay";
import { describePrescriptions } from "./prescriptionEditing";
import type { MoveDirection } from "./programEditing";
import type { WorkoutDraftExercise } from "./workoutDraft";

type ProgramExerciseRowProps = {
  exercise: WorkoutDraftExercise;
  isReordering: boolean;
  isFirst: boolean;
  isLast: boolean;
  onPress: () => void;
  onMove: (direction: MoveDirection) => void;
};

/** One exercise of the workout on one line: photo, name, sets. Tap to change it. */
export function ProgramExerciseRow({
  exercise,
  isReordering,
  isFirst,
  isLast,
  onPress,
  onMove,
}: ProgramExerciseRowProps) {
  const heading = exerciseHeading(exercise);

  return (
    <View style={styles.row}>
      <Pressable onPress={onPress} accessibilityRole="button" style={styles.main}>
        {/* Only the first photo: a list of moving pictures is hard to read. */}
        <ExerciseMediaFlip imageUrl={exercise.imageUrl} compact placeholder />
        <View style={styles.text}>
          <AppText tone="heading" style={styles.name}>
            {heading}
          </AppText>
          <Meta style={styles.sets}>{describePrescriptions(exercise.prescriptions)}</Meta>
          {exercise.notes ? <Meta numberOfLines={1}>{exercise.notes}</Meta> : null}
        </View>
      </Pressable>
      {isReordering ? (
        <>
          <MoveButton
            sign="↑"
            accessibilityLabel={`Sposta su ${heading}`}
            isDisabled={isFirst}
            onPress={() => onMove("earlier")}
          />
          <MoveButton
            sign="↓"
            accessibilityLabel={`Sposta giù ${heading}`}
            isDisabled={isLast}
            onPress={() => onMove("later")}
          />
        </>
      ) : null}
    </View>
  );
}

type MoveButtonProps = {
  sign: string;
  accessibilityLabel: string;
  isDisabled: boolean;
  onPress: () => void;
};

function MoveButton({ sign, accessibilityLabel, isDisabled, onPress }: MoveButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled }}
      style={[styles.move, isDisabled && styles.moveDisabled]}
    >
      <AppText tone="accent" style={styles.moveSign}>
        {sign}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 22,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  main: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 10,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontWeight: "700",
  },
  sets: {
    fontSize: 14,
  },
  move: {
    width: 44,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  moveDisabled: {
    opacity: 0.3,
  },
  moveSign: {
    fontSize: 20,
    fontWeight: "700",
    marginRight: spacing.xs,
  },
});
