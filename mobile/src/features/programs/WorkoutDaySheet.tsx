import { ScrollView, StyleSheet, View } from "react-native";
import { AppText, BottomSheet, Button, Field, Meta } from "../../components";
import { colors, spacing } from "../../theme";
import { TextAction } from "./TextAction";
import { WeekdayPicker } from "./WeekdayPicker";
import type { WorkoutDraftDay } from "./workoutDraft";

type WorkoutDaySheetProps = {
  day: WorkoutDraftDay;
  otherDays: readonly WorkoutDraftDay[];
  onRename: (name: string) => void;
  onToggleWeekday: (weekday: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onClose: () => void;
};

function weekHint(weekdayCount: number): string {
  if (weekdayCount === 0) {
    return "Nessun giorno fisso: lo scegli tu dalla Home quando vuoi.";
  }
  if (weekdayCount === 1) {
    return "Una volta a settimana. Puoi scegliere più giorni.";
  }
  return `${weekdayCount} volte a settimana.`;
}

/** Name and weekdays of one workout of the program. */
export function WorkoutDaySheet({
  day,
  otherDays,
  onRename,
  onToggleWeekday,
  onDuplicate,
  onRemove,
  onClose,
}: WorkoutDaySheetProps) {
  const isOnlyDay = otherDays.length === 0;
  const ownerOf = (weekday: number): string | null =>
    otherDays.find((other) => other.weekdays.includes(weekday))?.name ?? null;

  return (
    <BottomSheet visible onClose={onClose} title="Allenamento" style={styles.sheet}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Field
          value={day.name}
          onChangeText={onRename}
          placeholder="Nome dell'allenamento"
          autoCapitalize="sentences"
          accessibilityLabel="Nome dell'allenamento"
        />
        <AppText tone="heading" style={styles.question}>
          In quali giorni lo fai?
        </AppText>
        <WeekdayPicker selected={day.weekdays} onToggle={onToggleWeekday} ownerOf={ownerOf} />
        <Meta>{weekHint(day.weekdays.length)}</Meta>
        {isOnlyDay ? null : (
          <Meta>Se tocchi un giorno di un altro allenamento, passa a questo.</Meta>
        )}
        <Button label="Fatto" onPress={onClose} />
        <View style={styles.actions}>
          <View style={styles.action}>
            <TextAction label="Duplica" onPress={onDuplicate} />
          </View>
          {isOnlyDay ? null : (
            <View style={styles.action}>
              <TextAction label="Elimina" tone="danger" onPress={onRemove} />
            </View>
          )}
        </View>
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
    gap: 12,
    paddingBottom: spacing.lg,
  },
  question: {
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
  },
  action: {
    flex: 1,
  },
});
