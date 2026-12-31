import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, BackHeader, Button, Meta, Screen, Title } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { PasteProgramSheet } from "./PasteProgramSheet";
import {
  describeModelWeek,
  draftFromModel,
  PROGRAM_MODELS,
  type ProgramModel,
} from "./programModels";
import { TextAction } from "./TextAction";
import { WeekdayPicker } from "./WeekdayPicker";
import type { WorkoutDraft } from "./workoutDraft";

/** Monday, Wednesday, Friday. */
const USUAL_WEEKDAYS: readonly number[] = [0, 2, 4];

type ProgramStartProps = {
  onStart: (draft: WorkoutDraft) => void;
  onBack: () => void;
};

/** First step of a new program: which days, and what to start from. */
export function ProgramStart({ onStart, onBack }: ProgramStartProps) {
  const [weekdays, setWeekdays] = useState<readonly number[]>(USUAL_WEEKDAYS);
  const [chosenModel, setChosenModel] = useState<ProgramModel>(PROGRAM_MODELS[0]);
  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const toggleWeekday = (weekday: number) => {
    setWeekdays((current) => {
      const others = current.filter((value) => value !== weekday);
      const wasSelected = others.length < current.length;
      return wasSelected ? others : [...others, weekday].sort((a, b) => a - b);
    });
  };

  return (
    <Screen padded={false}>
      <BackHeader onPress={onBack} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Title>Nuova scheda</Title>
        <View style={styles.section}>
          <AppText tone="heading" style={styles.question}>
            In quali giorni ti alleni?
          </AppText>
          <WeekdayPicker selected={weekdays} onToggle={toggleWeekday} />
        </View>
        <View style={styles.section}>
          <AppText tone="heading" style={styles.question}>
            Da dove parti?
          </AppText>
          {PROGRAM_MODELS.map((model) => {
            const isChosen = model.id === chosenModel.id;
            return (
              <Pressable
                key={model.id}
                onPress={() => setChosenModel(model)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isChosen }}
                style={[styles.model, isChosen && styles.modelChosen]}
              >
                <View style={styles.modelText}>
                  <AppText tone="heading" style={styles.modelTitle}>
                    {model.title}
                  </AppText>
                  <Meta style={styles.modelDescription}>
                    {isChosen ? describeModelWeek(model, weekdays) : model.description}
                  </Meta>
                </View>
                <View style={[styles.radio, isChosen && styles.radioChosen]} />
              </Pressable>
            );
          })}
          <View style={styles.paste}>
            <TextAction
              label="Hai già una scheda scritta? Incollala"
              onPress={() => setIsPasteOpen(true)}
            />
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <Button
          label={weekdays.length === 0 ? "Crea senza giorni fissi" : "Crea scheda"}
          onPress={() => onStart(draftFromModel(chosenModel, weekdays))}
        />
      </View>
      {isPasteOpen ? (
        <PasteProgramSheet onRead={onStart} onClose={() => setIsPasteOpen(false)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: 12,
  },
  question: {
    fontSize: 17,
    fontWeight: "700",
  },
  model: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 72,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  modelChosen: {
    borderColor: colors.accent,
  },
  modelText: {
    flex: 1,
    gap: 2,
  },
  modelTitle: {
    fontWeight: "700",
  },
  modelDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.text,
  },
  radioChosen: {
    borderWidth: 8,
    borderColor: colors.accent,
    backgroundColor: colors.ink,
  },
  paste: {
    alignSelf: "flex-start",
    marginLeft: -spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
