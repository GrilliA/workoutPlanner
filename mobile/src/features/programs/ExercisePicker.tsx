import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { searchCatalogExercises } from "../../api";
import { AppText, Button, Field, Heading, Meta } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { ExerciseMediaFlip } from "../catalog";
import { COMMON_EXERCISES, type MuscleGroup } from "../catalog/mappers";
import { exerciseEnglishLine, exerciseHeading } from "./exerciseDisplay";
import { TextAction } from "./TextAction";
import {
  customWorkoutDraftExercise,
  workoutDraftExerciseFromCatalog,
  type PickableExercise,
  type WorkoutDraftExercise,
} from "./workoutDraft";

/** Catalog muscles (`primaryMuscles`) of each group. */
const CATALOG_MUSCLES: Record<MuscleGroup, readonly string[]> = {
  Petto: ["chest"],
  Schiena: ["lats", "middle back", "lower back", "traps"],
  Gambe: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "abductors"],
  Spalle: ["shoulders"],
  Braccia: ["biceps", "triceps", "forearms"],
};

const MUSCLE_GROUPS = Object.keys(CATALOG_MUSCLES) as MuscleGroup[];
const RESULT_LIMIT = 20;
const MIN_QUERY_LENGTH = 2;
const TYPING_PAUSE_MS = 300;

async function searchByName(nameQuery: string): Promise<PickableExercise[]> {
  const result = await searchCatalogExercises({ q: nameQuery, limit: RESULT_LIMIT });
  return result.items;
}

/** The catalog filters one muscle at a time. */
async function searchByMuscleGroup(group: MuscleGroup): Promise<PickableExercise[]> {
  const pages = await Promise.all(
    CATALOG_MUSCLES[group].map((muscle) =>
      searchCatalogExercises({ muscle, limit: RESULT_LIMIT }),
    ),
  );
  return pages.flatMap((page) => page.items);
}

/** The exercises known without the network, shown at once and before the others. */
function commonExercisesFor(nameQuery: string, group: MuscleGroup | null): PickableExercise[] {
  const lowerCaseQuery = nameQuery.toLowerCase();
  return COMMON_EXERCISES.filter((exercise) => {
    if (nameQuery !== "") {
      const names = `${exercise.nameIt} ${exercise.name}`.toLowerCase();
      return names.includes(lowerCaseQuery);
    }
    return group === null || exercise.muscleGroup === group;
  });
}

/** Each exercise once, in the place where it comes first. */
const withoutRepeated = (exercises: readonly PickableExercise[]): PickableExercise[] => {
  const exerciseById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  return [...exerciseById.values()];
};

type SearchOutcome = {
  key: string;
  items: PickableExercise[];
  hasFailed: boolean;
};

type Choice = { kind: "catalog"; exercise: PickableExercise } | { kind: "custom"; name: string };

const choiceKey = (choice: Choice): string =>
  choice.kind === "catalog" ? choice.exercise.id : `custom:${choice.name}`;

type ExercisePickerProps = {
  title: string;
  /** Picking one exercise in place of another, instead of a list to add. */
  isReplacing: boolean;
  defaultRestSec: number;
  onConfirm: (exercises: WorkoutDraftExercise[]) => void;
  onClose: () => void;
};

/** Catalog search with more than one choice at a time, added in the order they were tapped. */
export function ExercisePicker({
  title,
  isReplacing,
  defaultRestSec,
  onConfirm,
  onClose,
}: ExercisePickerProps) {
  const [query, setQuery] = useState("");
  /** Null = the most common ones. */
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const insets = useSafeAreaInsets();

  const typedName = query.trim();
  const nameQuery = typedName.length >= MIN_QUERY_LENGTH ? typedName : "";
  const isNameSearch = nameQuery !== "";
  const searchKey = isNameSearch ? `name:${nameQuery}` : `group:${group ?? "common"}`;
  const needsCatalog = isNameSearch || group !== null;
  // The answer to an earlier search is not for this one.
  const currentOutcome = outcome?.key === searchKey ? outcome : null;
  const isSearching = needsCatalog && currentOutcome === null;
  const foundExercises = withoutRepeated([
    ...commonExercisesFor(nameQuery, group),
    ...(currentOutcome?.items ?? []),
  ]);
  const hasExactName = foundExercises.some(
    (exercise) => exerciseHeading(exercise).toLowerCase() === nameQuery.toLowerCase(),
  );

  useEffect(() => {
    if (!needsCatalog) {
      return;
    }

    let isCancelled = false;
    const publish = (items: PickableExercise[], hasFailed: boolean) => {
      if (!isCancelled) {
        setOutcome({ key: searchKey, items, hasFailed });
      }
    };
    const search = () =>
      group !== null && !isNameSearch ? searchByMuscleGroup(group) : searchByName(nameQuery);
    const timer = setTimeout(
      () => {
        search()
          .then((items) => publish(items, false))
          .catch(() => publish([], true));
      },
      isNameSearch ? TYPING_PAUSE_MS : 0,
    );

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
    // searchKey stands for the name and the group.
  }, [searchKey, needsCatalog]);

  const toggleChoice = (choice: Choice) => {
    if (isReplacing) {
      setChoices([choice]);
      return;
    }
    setChoices((current) => {
      const others = current.filter((item) => choiceKey(item) !== choiceKey(choice));
      const wasChosen = others.length < current.length;
      return wasChosen ? others : [...current, choice];
    });
  };

  const pickGroup = (nextGroup: MuscleGroup | null) => {
    setGroup(nextGroup);
    setQuery("");
  };

  const confirm = () => {
    onConfirm(
      choices.map((choice) =>
        choice.kind === "catalog"
          ? workoutDraftExerciseFromCatalog(choice.exercise, defaultRestSec)
          : customWorkoutDraftExercise(choice.name, defaultRestSec),
      ),
    );
  };

  const positionOf = (choice: Choice): number =>
    choices.findIndex((item) => choiceKey(item) === choiceKey(choice)) + 1;

  const customChoice: Choice = { kind: "custom", name: nameQuery };
  // The custom exercises already chosen stay in the list after the search changes.
  const otherCustomChoices = choices.filter(
    (choice) => choice.kind === "custom" && choice.name !== nameQuery,
  );

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[styles.screen, Platform.OS === "android" && { paddingTop: insets.top }]}
      >
        <View style={styles.header}>
          <Heading numberOfLines={1} style={styles.title}>
            {title}
          </Heading>
          <TextAction label="Annulla" onPress={onClose} />
        </View>
        <View style={styles.search}>
          <Field
            placeholder="Cerca un esercizio"
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            accessibilityLabel="Cerca un esercizio"
          />
        </View>
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.groups}
          >
            <GroupChip
              label="Più usati"
              isSelected={!isNameSearch && group === null}
              onPress={() => pickGroup(null)}
            />
            {MUSCLE_GROUPS.map((muscleGroup) => (
              <GroupChip
                key={muscleGroup}
                label={muscleGroup}
                isSelected={!isNameSearch && group === muscleGroup}
                onPress={() => pickGroup(muscleGroup)}
              />
            ))}
          </ScrollView>
        </View>

        <ScrollView
          style={styles.results}
          contentContainerStyle={styles.resultsContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {otherCustomChoices.map((choice) =>
            choice.kind === "custom" ? (
              <ResultRow
                key={choiceKey(choice)}
                title={choice.name}
                subtitle="Esercizio tuo"
                position={positionOf(choice)}
                onPress={() => toggleChoice(choice)}
              />
            ) : null,
          )}
          {foundExercises.map((exercise) => {
            const choice: Choice = { kind: "catalog", exercise };
            return (
              <ResultRow
                key={exercise.id}
                title={exerciseHeading(exercise)}
                subtitle={exerciseEnglishLine({ ...exercise, nameEn: exercise.name })}
                imageUrl={exercise.imageUrl}
                position={positionOf(choice)}
                onPress={() => toggleChoice(choice)}
              />
            );
          })}
          {isNameSearch && !hasExactName ? (
            <ResultRow
              title={`Crea «${nameQuery}»`}
              subtitle="Un esercizio tuo, fuori dal catalogo"
              position={positionOf(customChoice)}
              onPress={() => toggleChoice(customChoice)}
            />
          ) : null}
          {isSearching ? <Meta style={styles.status}>Ricerca…</Meta> : null}
          {currentOutcome?.hasFailed ? (
            <Meta style={styles.status}>
              Catalogo non raggiungibile: qui trovi solo gli esercizi più usati.
            </Meta>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
          <Button
            label={confirmLabel(choices.length, isReplacing)}
            onPress={confirm}
            disabled={choices.length === 0}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function confirmLabel(choiceCount: number, isReplacing: boolean): string {
  if (isReplacing) {
    return "Usa questo esercizio";
  }
  if (choiceCount === 0) {
    return "Scegli gli esercizi";
  }
  return choiceCount === 1 ? "Aggiungi 1 esercizio" : `Aggiungi ${choiceCount} esercizi`;
}

type GroupChipProps = {
  label: string;
  isSelected: boolean;
  onPress: () => void;
};

function GroupChip({ label, isSelected, onPress }: GroupChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.group, isSelected && styles.groupSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
    >
      <AppText style={[styles.groupLabel, isSelected && styles.groupLabelSelected]}>
        {label}
      </AppText>
    </Pressable>
  );
}

type ResultRowProps = {
  title: string;
  subtitle: string | null;
  imageUrl?: string | null;
  /** 1 for the first chosen; 0 when it is not chosen. */
  position: number;
  onPress: () => void;
};

function ResultRow({ title, subtitle, imageUrl, position, onPress }: ResultRowProps) {
  const isChosen = position > 0;
  return (
    <Pressable
      onPress={onPress}
      style={styles.result}
      accessibilityRole="button"
      accessibilityState={{ selected: isChosen }}
    >
      <ExerciseMediaFlip imageUrl={imageUrl} compact placeholder />
      <View style={styles.resultText}>
        <AppText tone="heading" style={styles.resultTitle}>
          {title}
        </AppText>
        {subtitle ? <Meta>{subtitle}</Meta> : null}
      </View>
      <View style={[styles.mark, isChosen && styles.markChosen]}>
        <AppText style={[styles.markLabel, isChosen && styles.markLabelChosen]}>
          {isChosen ? position : "+"}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
  },
  title: {
    flex: 1,
  },
  search: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  groups: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  group: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  groupSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  groupLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textHeading,
  },
  groupLabelSelected: {
    color: colors.onInk,
  },
  results: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 76,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultText: {
    flex: 1,
  },
  resultTitle: {
    fontWeight: "700",
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
  },
  markChosen: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  markLabel: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: "800",
  },
  markLabelChosen: {
    color: colors.onAccent,
  },
  status: {
    paddingVertical: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
