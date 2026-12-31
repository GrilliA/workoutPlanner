import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError, saveWorkoutProgram } from "../../api";
import {
  AppText,
  BackButton,
  Body,
  BottomSheet,
  Button,
  ErrorBanner,
  fontForWeight,
  Meta,
  Screen,
} from "../../components";
import { colors, radii, spacing } from "../../theme";
import { useKeyboardVisible } from "../../utils/useKeyboardVisible";
import { exerciseHeading } from "./exerciseDisplay";
import { ExercisePicker } from "./ExercisePicker";
import { ExerciseSheet } from "./ExerciseSheet";
import { ProgramExerciseCard } from "./ProgramExerciseCard";
import { ProgramExerciseRow } from "./ProgramExerciseRow";
import { useLeaveConfirmation } from "./useLeaveConfirmation";
import {
  copyDay,
  describeDay,
  newDay,
  toggleDayWeekday,
  withDay,
  withExercise,
  withExerciseCopy,
  withMovedExercise,
  withoutExercise,
  withReplacedExercise,
} from "./programEditing";
import { TextAction } from "./TextAction";
import { describeWeekdays } from "./weekdays";
import { WorkoutDaySheet } from "./WorkoutDaySheet";
import {
  findInvalidDay,
  toWorkoutProgramInput,
  validateWorkoutDraft,
  type WorkoutDraft,
  type WorkoutDraftDay,
  type WorkoutDraftExercise,
} from "./workoutDraft";

type OpenPanel =
  | { kind: "exercise"; exerciseKey: string }
  | { kind: "day" }
  | { kind: "picker" };

type Undo = { message: string; draft: WorkoutDraft };

type WorkoutBuilderProps = {
  initialDraft: WorkoutDraft;
  workoutId?: number;
  readOnly?: boolean;
  /** In place of the "sola lettura" line, for a program that starts later. */
  readOnlyNote?: string;
  /** Workout to show first (a day tapped on the Home). */
  initialDayId?: number;
  /** Keeps an unsaved new program on the phone; false when it could not. */
  onKeepDraft?: (draft: WorkoutDraft) => boolean;
  /** Right after the server stored it, even if the screen is going away. */
  onStored?: () => void;
  /** The way out of the screen, once saved. */
  onSaved: (draft: WorkoutDraft) => void;
};

/** The whole program on one screen: workouts on top, exercises below, one save. */
export function WorkoutBuilder({
  initialDraft,
  workoutId,
  readOnly = false,
  readOnlyNote,
  initialDayId,
  onKeepDraft,
  onStored,
  onSaved,
}: WorkoutBuilderProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [activeDayKey, setActiveDayKey] = useState(
    () => initialDraft.days.find((day) => day.id === initialDayId)?.key ?? null,
  );
  const [openPanel, setOpenPanel] = useState<OpenPanel | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [isDraftKept, setIsDraftKept] = useState(() => onKeepDraft?.(initialDraft) ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const isKeyboardVisible = useKeyboardVisible();

  const isNewProgram = workoutId === undefined;
  const hasUnsavedChanges = isNewProgram || draft !== initialDraft;
  const losesChanges = !readOnly && !isSaved && hasUnsavedChanges && !isDraftKept;

  const leaveConfirmation = useLeaveConfirmation(losesChanges, isSaving && !isSaved);

  // After the render that turns the leave confirmation off, so it does not stop the way out.
  useEffect(() => {
    if (isSaved) {
      onSaved(draft);
    }
  }, [isSaved]);

  const activeDay = draft.days.find((day) => day.key === activeDayKey) ?? draft.days[0];

  const changeDraft = (nextDraft: WorkoutDraft, nextUndo: Undo | null = null) => {
    setDraft(nextDraft);
    setUndo(nextUndo);
    setIsDraftKept(onKeepDraft?.(nextDraft) ?? false);
  };

  const save = async () => {
    const invalid = validateWorkoutDraft(draft);
    if (invalid) {
      setError(invalid);
      setActiveDayKey(findInvalidDay(draft)?.key ?? activeDayKey);
      return;
    }

    setIsSaving(true);
    setError(null);
    setUndo(null);
    try {
      await saveWorkoutProgram(toWorkoutProgramInput(draft), workoutId);
      onStored?.();
      setIsSaved(true);
    } catch (err) {
      setError(ApiError.messageFrom(err, "Salvataggio fallito"));
      setIsSaving(false);
    }
  };

  const openDay = (dayKey: string) => {
    setActiveDayKey(dayKey);
    setIsReordering(false);
  };

  const addDay = () => {
    const day = newDay(draft.days);
    changeDraft({ ...draft, days: [...draft.days, day] });
    openDay(day.key);
    setOpenPanel({ kind: "day" });
  };

  if (!activeDay) {
    return (
      <Screen>
        <BackButton onPress={() => router.back()} />
        <ErrorBanner message="Questa scheda non ha allenamenti" />
      </Screen>
    );
  }

  const changeActiveDay = (
    change: (day: WorkoutDraftDay) => WorkoutDraftDay,
    nextUndo: Undo | null = null,
  ) => changeDraft(withDay(draft, activeDay.key, change), nextUndo);

  const duplicateDay = () => {
    const copy = copyDay(activeDay);
    changeDraft({ ...draft, days: [...draft.days, copy] });
    openDay(copy.key);
    setOpenPanel({ kind: "day" });
  };

  const removeDay = () => {
    const days = draft.days.filter((day) => day.key !== activeDay.key);
    changeDraft({ ...draft, days }, { message: `${activeDay.name} eliminato`, draft });
    setActiveDayKey(null);
    setOpenPanel(null);
  };

  const removeExercise = (exercise: WorkoutDraftExercise) => {
    const message = `${exerciseHeading(exercise)} tolto`;
    changeActiveDay((day) => withoutExercise(day, exercise.key), { message, draft });
    setOpenPanel(null);
  };

  const replaceExercise = (
    exercise: WorkoutDraftExercise,
    replacement: WorkoutDraftExercise,
  ) => {
    setOpenPanel(null);
    const isTheSame =
      replacement.catalogId !== null && replacement.catalogId === exercise.catalogId;
    if (isTheSame) {
      return;
    }
    const message = `${exerciseHeading(exercise)} cambiato`;
    changeActiveDay((day) => withReplacedExercise(day, exercise.key, replacement), {
      message,
      draft,
    });
  };

  const addExercises = (exercises: WorkoutDraftExercise[]) => {
    changeActiveDay((day) => ({ ...day, exercises: [...day.exercises, ...exercises] }));
    setOpenPanel(null);
  };

  const openExercise =
    openPanel?.kind === "exercise"
      ? activeDay.exercises.find((exercise) => exercise.key === openPanel.exerciseKey)
      : undefined;
  const draftStatus = isDraftKept ? "Bozza salvata sul telefono" : "Non ancora salvata";
  const readOnlyLine = readOnlyNote ?? "Scheda del coach: sola lettura. Puoi usarla dalla Home.";

  return (
    <Screen padded={false}>
      {/* What is being saved must not change under the request. */}
      <View style={styles.body} pointerEvents={isSaving ? "none" : "auto"}>
        <View style={styles.header}>
          <BackButton onPress={() => router.back()} />
          <View style={styles.headerText}>
            <TextInput
              value={draft.name}
              onChangeText={(name) => changeDraft({ ...draft, name })}
              editable={!readOnly && !isSaving}
              placeholder="Nome della scheda"
              placeholderTextColor={colors.text}
              accessibilityLabel="Nome della scheda"
              style={[
                styles.name,
                !readOnly && styles.nameEditable,
                fontForWeight(styles.name),
              ]}
            />
            {!readOnly && hasUnsavedChanges ? <Meta>{draftStatus}</Meta> : null}
          </View>
        </View>
        {readOnly ? <Body style={styles.readOnlyNote}>{readOnlyLine}</Body> : null}

        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabs}
            keyboardShouldPersistTaps="handled"
          >
            {draft.days.map((day) => (
              <DayTab
                key={day.key}
                day={day}
                isActive={day.key === activeDay.key}
                onPress={() => openDay(day.key)}
              />
            ))}
            {readOnly ? null : (
              <Pressable
                onPress={addDay}
                accessibilityRole="button"
                accessibilityLabel="Aggiungi allenamento"
                style={styles.addTab}
              >
                <AppText tone="accent" style={styles.addTabLabel}>
                  +
                </AppText>
              </Pressable>
            )}
          </ScrollView>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.dayBar}>
            <Meta style={styles.daySummary}>{describeDay(activeDay)}</Meta>
            {!readOnly && activeDay.exercises.length > 1 ? (
              <TextAction
                label={isReordering ? "Fine" : "Riordina"}
                onPress={() => setIsReordering(!isReordering)}
              />
            ) : null}
            {readOnly ? null : (
              <TextAction
                label="Giorni"
                accessibilityLabel={`Nome e giorni di ${activeDay.name}`}
                onPress={() => setOpenPanel({ kind: "day" })}
              />
            )}
          </View>

          {activeDay.exercises.length === 0 && !readOnly ? (
            <Body style={styles.empty}>
              Scegli gli esercizi di questo allenamento. Puoi selezionarne più di uno insieme.
            </Body>
          ) : null}

          {activeDay.exercises.map((exercise, index) =>
            readOnly ? (
              <ProgramExerciseCard
                key={exercise.key}
                exercise={exercise}
                index={index + 1}
                prescriptions={exercise.prescriptions}
              >
                {exercise.notes ? <Body>{exercise.notes}</Body> : null}
              </ProgramExerciseCard>
            ) : (
              <ProgramExerciseRow
                key={exercise.key}
                exercise={exercise}
                isReordering={isReordering}
                isFirst={index === 0}
                isLast={index === activeDay.exercises.length - 1}
                onPress={() => setOpenPanel({ kind: "exercise", exerciseKey: exercise.key })}
                onMove={(direction) =>
                  changeActiveDay((day) => withMovedExercise(day, exercise.key, direction))
                }
              />
            ),
          )}

          {readOnly ? null : (
            <Pressable
              onPress={() => setOpenPanel({ kind: "picker" })}
              accessibilityRole="button"
              style={styles.addExercises}
            >
              <AppText tone="accent" style={styles.strong}>
                + Aggiungi esercizi
              </AppText>
            </Pressable>
          )}
        </ScrollView>

        {undo ? (
          <View style={styles.undo} accessibilityLiveRegion="polite">
            <AppText style={styles.undoMessage}>{undo.message}</AppText>
            <Pressable
              onPress={() => changeDraft(undo.draft)}
              accessibilityRole="button"
              style={styles.undoAction}
            >
              <AppText style={styles.undoLabel}>Annulla</AppText>
            </Pressable>
          </View>
        ) : null}

        {error ? (
          <View style={styles.error} accessibilityLiveRegion="assertive">
            <ErrorBanner message={error} />
          </View>
        ) : null}
      </View>

      {readOnly || isKeyboardVisible ? null : (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <Button
            label={isSaving ? "Salvataggio…" : "Salva scheda"}
            onPress={() => void save()}
            disabled={isSaving || !hasUnsavedChanges}
          />
        </View>
      )}

      {openExercise ? (
        <ExerciseSheet
          key={openExercise.key}
          exercise={openExercise}
          onChange={(exercise) => changeActiveDay((day) => withExercise(day, exercise))}
          defaultRestSec={draft.defaultRestSec}
          onReplace={(replacement) => replaceExercise(openExercise, replacement)}
          onDuplicate={() => {
            changeActiveDay((day) => withExerciseCopy(day, openExercise.key));
            setOpenPanel(null);
          }}
          onRemove={() => removeExercise(openExercise)}
          onClose={() => setOpenPanel(null)}
        />
      ) : null}

      {openPanel?.kind === "day" ? (
        <WorkoutDaySheet
          day={activeDay}
          otherDays={draft.days.filter((day) => day.key !== activeDay.key)}
          onRename={(name) => changeActiveDay((day) => ({ ...day, name }))}
          onToggleWeekday={(weekday) =>
            changeDraft(toggleDayWeekday(draft, activeDay.key, weekday))
          }
          onDuplicate={duplicateDay}
          onRemove={removeDay}
          onClose={() => setOpenPanel(null)}
        />
      ) : null}

      {openPanel?.kind === "picker" ? (
        <ExercisePicker
          title={`Aggiungi a ${activeDay.name}`}
          isReplacing={false}
          defaultRestSec={draft.defaultRestSec}
          onConfirm={addExercises}
          onClose={() => setOpenPanel(null)}
        />
      ) : null}

      <BottomSheet
        visible={leaveConfirmation.isOpen}
        onClose={leaveConfirmation.stay}
        title="Uscire senza salvare?"
      >
        <Body style={styles.leaveMessage}>Le modifiche alla scheda andranno perse.</Body>
        <Button label="Resta" onPress={leaveConfirmation.stay} />
        <Button variant="ghost" label="Esci senza salvare" onPress={leaveConfirmation.leave} />
      </BottomSheet>
    </Screen>
  );
}

type DayTabProps = {
  day: WorkoutDraftDay;
  isActive: boolean;
  onPress: () => void;
};

function DayTab({ day, isActive, onPress }: DayTabProps) {
  const labelStyle = isActive ? styles.tabLabelActive : styles.tabLabel;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      style={[styles.tab, isActive && styles.tabActive]}
    >
      <AppText numberOfLines={1} style={[styles.tabName, labelStyle]}>
        {day.name.trim() || "Senza nome"}
      </AppText>
      <AppText numberOfLines={1} style={[styles.tabWeekdays, labelStyle]}>
        {describeWeekdays(day.weekdays)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  error: {
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingTop: spacing.sm,
    paddingLeft: spacing.sm,
    paddingRight: spacing.lg,
  },
  headerText: {
    flex: 1,
  },
  name: {
    padding: 0,
    minHeight: 36,
    color: colors.textHeading,
    fontSize: 22,
    fontWeight: "800",
  },
  nameEditable: {
    borderBottomWidth: 1,
    borderBottomColor: colors.accentBorder,
    borderStyle: "dashed",
  },
  readOnlyNote: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  tabs: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  tab: {
    minWidth: 84,
    maxWidth: 200,
    height: 56,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tabActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  tabLabel: {
    color: colors.textHeading,
  },
  tabLabelActive: {
    color: colors.onInk,
  },
  tabName: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: "700",
  },
  tabWeekdays: {
    fontSize: 13,
    lineHeight: 18,
  },
  addTab: {
    width: 56,
    height: 56,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  addTabLabel: {
    fontSize: 24,
    lineHeight: 28,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  dayBar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    marginRight: -spacing.sm,
  },
  daySummary: {
    flex: 1,
  },
  empty: {
    textAlign: "center",
    paddingVertical: spacing.lg,
  },
  addExercises: {
    minHeight: 56,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  strong: {
    fontWeight: "700",
  },
  undo: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingLeft: 20,
    paddingRight: spacing.sm,
    minHeight: 56,
    borderRadius: 20,
    backgroundColor: colors.ink,
  },
  undoMessage: {
    flex: 1,
    color: colors.onInk,
  },
  undoAction: {
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  undoLabel: {
    color: colors.accentBorder,
    fontWeight: "800",
  },
  footer: {
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  leaveMessage: {
    textAlign: "center",
  },
});
