import {
  parseSchedaTxt,
  SCHEDA_TXT_AI_PROMPT,
  SCHEDA_TXT_EXAMPLE,
} from "@shared/schedaTxt";
import { useState } from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";
import { Body, BottomSheet, Button, ErrorBanner, Field } from "../../components";
import { colors, spacing } from "../../theme";
import { TextAction } from "./TextAction";
import { workoutDraftFromSchedaTxt, type WorkoutDraft } from "./workoutDraft";

const MIN_TEXT_LENGTH = 10;

type PasteProgramSheetProps = {
  onRead: (draft: WorkoutDraft) => void;
  onClose: () => void;
};

/** A program already written somewhere else becomes a draft to check. */
export function PasteProgramSheet({ onRead, onClose }: PasteProgramSheetProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sharePrompt = async () => {
    try {
      await Share.share({ message: SCHEDA_TXT_AI_PROMPT });
    } catch {
      setError("Impossibile condividere le istruzioni");
    }
  };

  const readText = () => {
    const parsed = parseSchedaTxt(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onRead(workoutDraftFromSchedaTxt(parsed.value));
  };

  return (
    <BottomSheet visible onClose={onClose} title="Incolla la scheda" style={styles.sheet}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {error ? <ErrorBanner message={error} /> : null}
        <Body>
          Il testo deve seguire il formato dell'esempio. Se la scheda è scritta in un altro
          modo, condividi le istruzioni con ChatGPT o Claude e fattela convertire.
        </Body>
        <View style={styles.helpers}>
          <TextAction label="Vedi un esempio" onPress={() => setText(SCHEDA_TXT_EXAMPLE)} />
          <TextAction label="Condividi le istruzioni" onPress={() => void sharePrompt()} />
        </View>
        <Field
          placeholder="Incolla qui la scheda"
          value={text}
          onChangeText={setText}
          multiline
          style={styles.text}
          accessibilityLabel="Testo della scheda"
        />
        <Button
          label="Leggi la scheda"
          onPress={readText}
          disabled={text.trim().length < MIN_TEXT_LENGTH}
        />
        <TextAction label="Annulla" onPress={onClose} />
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: colors.bg,
    paddingBottom: 0,
  },
  scroll: {
    flexGrow: 0,
  },
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  helpers: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginHorizontal: -spacing.sm,
  },
  text: {
    height: 220,
    textAlignVertical: "top",
  },
});
