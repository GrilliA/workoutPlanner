import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Body, Button, Mascot, Screen, Title } from "../../components";
import { spacing } from "../../theme";

type ProgramSavedProps = {
  /** "3 allenamenti, 6 giorni a settimana". */
  summary: string;
};

/** The new program is on the server: where to go next. */
export function ProgramSaved({ summary }: ProgramSavedProps) {
  return (
    <Screen>
      <View style={styles.message}>
        <Mascot name="notebook" />
        <Title style={styles.centered}>Scheda pronta</Title>
        <Body style={styles.centered}>{summary}</Body>
      </View>
      <Button label="Vai alla Home" onPress={() => router.replace("/(app)")} />
      <Button
        variant="ghost"
        label="Vedi le schede"
        onPress={() => router.replace("/(app)/workouts")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  centered: {
    textAlign: "center",
  },
});
