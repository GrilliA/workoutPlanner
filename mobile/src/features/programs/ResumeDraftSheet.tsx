import { StyleSheet } from "react-native";
import { Body, BottomSheet, Button } from "../../components";
import { describeProgram } from "./programEditing";
import type { WorkoutDraft } from "./workoutDraft";

type ResumeDraftSheetProps = {
  /** Null = nothing to resume. */
  draft: WorkoutDraft | null;
  onResume: (draft: WorkoutDraft) => void;
  onDiscard: () => void;
};

export function ResumeDraftSheet({ draft, onResume, onDiscard }: ResumeDraftSheetProps) {
  if (!draft) {
    return null;
  }

  const name = draft.name.trim() || "Senza nome";
  const resume = () => onResume(draft);

  return (
    <BottomSheet visible onClose={resume} title="Hai una scheda a metà" closeLabel="Riprendi">
      <Body style={styles.message}>
        {name}: {describeProgram(draft)}
      </Body>
      <Button label="Riprendi" onPress={resume} />
      <Button variant="ghost" label="Butta e ricomincia" onPress={onDiscard} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    textAlign: "center",
  },
});
