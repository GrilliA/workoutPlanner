import { Pressable, StyleSheet, View } from "react-native";
import { AppText, Meta } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { WEEKDAY_LABELS_SHORT, WEEKDAY_NAMES } from "./weekdays";

type WeekdayPickerProps = {
  selected: readonly number[];
  onToggle: (weekday: number) => void;
  /** The other workout that has this weekday, shown under it. */
  ownerOf?: (weekday: number) => string | null;
};

/** The seven days in one row; more than one can be on. */
export function WeekdayPicker({ selected, onToggle, ownerOf }: WeekdayPickerProps) {
  return (
    <View style={styles.row}>
      {WEEKDAY_LABELS_SHORT.map((label, weekday) => {
        const isSelected = selected.includes(weekday);
        const owner = ownerOf?.(weekday) ?? null;
        const weekdayName = WEEKDAY_NAMES[weekday] ?? label;
        return (
          <View key={label} style={styles.column}>
            <Pressable
              onPress={() => onToggle(weekday)}
              style={[styles.day, isSelected && styles.daySelected]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={owner ? `${weekdayName}, ora ${owner}` : weekdayName}
            >
              <AppText style={[styles.label, isSelected && styles.labelSelected]}>
                {label}
              </AppText>
            </Pressable>
            {ownerOf ? (
              <Meta numberOfLines={1} style={styles.owner}>
                {owner ?? ""}
              </Meta>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 6,
  },
  column: {
    flex: 1,
    gap: spacing.xs,
  },
  day: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  daySelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textHeading,
  },
  labelSelected: {
    color: colors.onInk,
  },
  owner: {
    fontSize: 12,
    textAlign: "center",
  },
});
