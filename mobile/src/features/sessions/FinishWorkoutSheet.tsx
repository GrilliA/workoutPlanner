import { StyleSheet, View } from "react-native";
import type { Exercise } from "../../api";
import { Body, BottomSheet, Button } from "../../components";
import { spacing } from "../../theme";
import { exerciseHeading } from "../programs";

type FinishWorkoutSheetProps = {
  visible: boolean;
  incompleteExercises: readonly Exercise[];
  onFinish: () => void;
  onClose: () => void;
};

/** Asked only when something is left to do: a finished workout cannot be reopened. */
export function FinishWorkoutSheet({
  visible,
  incompleteExercises,
  onFinish,
  onClose,
}: FinishWorkoutSheetProps) {
  const names = incompleteExercises.map(exerciseHeading).join(", ");

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Terminare l'allenamento?">
      <View style={styles.content}>
        <Body style={styles.message}>
          Restano da completare: {names}. Dopo non puoi riaprire l'allenamento.
        </Body>
        <Button label="Continua l'allenamento" onPress={onClose} />
        <Button variant="ghost" label="Termina lo stesso" onPress={onFinish} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
  },
  message: {
    textAlign: "center",
    marginBottom: spacing.sm,
  },
});
