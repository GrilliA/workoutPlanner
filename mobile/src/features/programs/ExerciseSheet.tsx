import { useState } from "react";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { EXERCISE_NOTES_MAX_LENGTH } from "../../api/schemas/exercise";
import { AppText, BottomSheet, Button, Card, Field, Heading, Meta } from "../../components";
import { colors, spacing } from "../../theme";
import { formatDecimal } from "../../utils/decimalInput";
import { ExerciseMediaFlip } from "../catalog";
import { exerciseEnglishLine, exerciseHeading } from "./exerciseDisplay";
import { ExercisePicker } from "./ExercisePicker";
import { NumberField } from "./NumberField";
import type { DraftPrescription } from "./prescriptionDraft";
import {
  formatReps,
  hasEqualSets,
  LOAD_STEP,
  REST_STEP_SEC,
  withEqualSets,
  withLoad,
  withReps,
  withRest,
  withSetCount,
} from "./prescriptionEditing";
import { StepperRow } from "./StepperRow";
import { TextAction } from "./TextAction";
import type { WorkoutDraftExercise } from "./workoutDraft";

type ExerciseSheetProps = {
  exercise: WorkoutDraftExercise;
  defaultRestSec: number;
  onChange: (exercise: WorkoutDraftExercise) => void;
  onReplace: (replacement: WorkoutDraftExercise) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onClose: () => void;
};

const isPercentLoad = (item: DraftPrescription): boolean => item.loadUnit === "percent_1rm";

function restingLoad(item: DraftPrescription): string | undefined {
  if (item.loadValue === null) {
    return undefined;
  }
  const unit = isPercentLoad(item) ? "%" : " kg";
  return `${formatDecimal(item.loadValue)}${unit}`;
}

/** Sets, reps, load and rest of one exercise. Every change is kept at once. */
export function ExerciseSheet({
  exercise,
  defaultRestSec,
  onChange,
  onReplace,
  onDuplicate,
  onRemove,
  onClose,
}: ExerciseSheetProps) {
  const { prescriptions } = exercise;
  const [showsEachSet, setShowsEachSet] = useState(() => !hasEqualSets(prescriptions));
  // Given back while the sheet is open, when the athlete changes their mind.
  const [removedSets, setRemovedSets] = useState<DraftPrescription[]>([]);
  const [differentSets, setDifferentSets] = useState<DraftPrescription[] | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [firstSet] = prescriptions;
  const english = exerciseEnglishLine(exercise);

  const changeSets = (nextPrescriptions: DraftPrescription[]) =>
    onChange({ ...exercise, prescriptions: nextPrescriptions });
  const changeEverySet = (change: (item: DraftPrescription) => DraftPrescription) =>
    changeSets(prescriptions.map(change));
  const changeSet = (
    key: string,
    change: (item: DraftPrescription) => DraftPrescription,
  ) => changeSets(prescriptions.map((item) => (item.key === key ? change(item) : item)));

  const onToggleEachSet = (isOn: boolean) => {
    setShowsEachSet(isOn);
    if (!isOn) {
      setDifferentSets(prescriptions);
      changeSets(withEqualSets(prescriptions));
      return;
    }
    if (differentSets) {
      changeSets(differentSets);
    }
  };

  const changeSetCount = (setCount: number) => {
    const change = withSetCount(prescriptions, removedSets, setCount);
    setRemovedSets(change.removed);
    setDifferentSets(null);
    changeSets(change.prescriptions);
  };

  return (
    <BottomSheet visible onClose={onClose} style={styles.sheet}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <ExerciseMediaFlip
            imageUrl={exercise.imageUrl}
            imageUrlEnd={exercise.imageUrlEnd}
            compact
            placeholder
          />
          <View style={styles.headerText}>
            <Heading>{exerciseHeading(exercise)}</Heading>
            {english ? <Meta>{english}</Meta> : null}
          </View>
          <TextAction label="Cambia" onPress={() => setIsPickerOpen(true)} />
        </View>

        <Card style={styles.steppers}>
          <StepperRow
            label="Serie"
            value={prescriptions.length}
            isLast={showsEachSet}
            onStep={(direction) => changeSetCount(prescriptions.length + direction)}
            onType={(setCount) => {
              if (setCount !== null) {
                changeSetCount(setCount);
              }
            }}
          />
          {firstSet && !showsEachSet ? (
            <>
              <StepperRow
                label="Ripetizioni"
                value={Number(firstSet.reps)}
                restingText={formatReps(firstSet)}
                onStep={(direction) =>
                  changeEverySet((item) => withReps(item, Number(item.reps) + direction))
                }
                onType={(reps) => {
                  if (reps !== null) {
                    changeEverySet((item) => withReps(item, reps));
                  }
                }}
              />
              <StepperRow
                label="Carico"
                value={firstSet.loadValue}
                restingText={restingLoad(firstSet)}
                placeholder="Libero"
                isDecimal
                onStep={(direction) =>
                  changeEverySet((item) =>
                    withLoad(item, (item.loadValue ?? 0) + direction * LOAD_STEP),
                  )
                }
                onType={(load) => changeEverySet((item) => withLoad(item, load))}
              />
              <StepperRow
                label="Recupero"
                value={firstSet.restSec}
                restingText={`${firstSet.restSec} s`}
                isLast
                onStep={(direction) =>
                  changeEverySet((item) =>
                    withRest(item, item.restSec + direction * REST_STEP_SEC),
                  )
                }
                onType={(restSec) => {
                  if (restSec !== null) {
                    changeEverySet((item) => withRest(item, restSec));
                  }
                }}
              />
            </>
          ) : null}
        </Card>

        <View style={styles.switchRow}>
          <AppText tone="heading" style={styles.strong}>
            Serie diverse tra loro
          </AppText>
          <Switch
            value={showsEachSet}
            onValueChange={onToggleEachSet}
            trackColor={{ true: colors.accentText, false: colors.border }}
            thumbColor={colors.surface}
            accessibilityLabel="Serie diverse tra loro"
          />
        </View>

        {showsEachSet ? (
          <View style={styles.setRows}>
            <View style={styles.setRow}>
              <Meta style={styles.setNumber}>Serie</Meta>
              <Meta style={styles.columnLabel}>Reps</Meta>
              <Meta style={styles.columnLabel}>{firstSet && isPercentLoad(firstSet) ? "%" : "Kg"}</Meta>
              <Meta style={styles.columnLabel}>Recupero (s)</Meta>
            </View>
            {prescriptions.map((item, index) => (
              <SetRow
                key={item.key}
                item={item}
                setNumber={index + 1}
                onChange={(change) => changeSet(item.key, change)}
              />
            ))}
          </View>
        ) : null}

        <Field
          placeholder="Nota, per esempio: fermo in basso"
          value={exercise.notes ?? ""}
          onChangeText={(notes) => onChange({ ...exercise, notes: notes === "" ? null : notes })}
          maxLength={EXERCISE_NOTES_MAX_LENGTH}
          autoCapitalize="sentences"
          accessibilityLabel="Nota"
        />
        <Button label="Fatto" onPress={onClose} />
        <View style={styles.actions}>
          <View style={styles.action}>
            <TextAction label="Duplica" onPress={onDuplicate} />
          </View>
          <View style={styles.action}>
            <TextAction label="Togli" tone="danger" onPress={onRemove} />
          </View>
        </View>
      </ScrollView>

      {/* Inside the sheet: iOS does not show a modal opened while another one closes. */}
      {isPickerOpen ? (
        <ExercisePicker
          title="Cambia esercizio"
          isReplacing
          defaultRestSec={defaultRestSec}
          onConfirm={([replacement]) => {
            if (replacement) {
              onReplace(replacement);
            }
          }}
          onClose={() => setIsPickerOpen(false)}
        />
      ) : null}
    </BottomSheet>
  );
}

type SetRowProps = {
  item: DraftPrescription;
  setNumber: number;
  onChange: (change: (item: DraftPrescription) => DraftPrescription) => void;
};

function SetRow({ item, setNumber, onChange }: SetRowProps) {
  return (
    <View style={styles.setRow}>
      <AppText tone="heading" style={[styles.setNumber, styles.strong]}>
        {setNumber}
      </AppText>
      <View style={styles.setField}>
        <NumberField
          boxed
          value={Number(item.reps)}
          restingText={formatReps(item)}
          accessibilityLabel={`Ripetizioni serie ${setNumber}`}
          onChange={(reps) => {
            if (reps !== null) {
              onChange((current) => withReps(current, reps));
            }
          }}
        />
      </View>
      <View style={styles.setField}>
        <NumberField
          boxed
          isDecimal
          value={item.loadValue}
          placeholder="–"
          accessibilityLabel={`Carico serie ${setNumber}`}
          onChange={(load) => onChange((current) => withLoad(current, load))}
        />
      </View>
      <View style={styles.setField}>
        <NumberField
          boxed
          value={item.restSec}
          accessibilityLabel={`Recupero serie ${setNumber}, secondi`}
          onChange={(restSec) => {
            if (restSec !== null) {
              onChange((current) => withRest(current, restSec));
            }
          }}
        />
      </View>
    </View>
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
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  steppers: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    marginBottom: 0,
  },
  strong: {
    fontWeight: "700",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
  setRows: {
    gap: spacing.sm,
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  setNumber: {
    width: 40,
  },
  columnLabel: {
    flex: 1,
    textAlign: "center",
  },
  setField: {
    flex: 1,
  },
  actions: {
    flexDirection: "row",
  },
  action: {
    flex: 1,
  },
});
