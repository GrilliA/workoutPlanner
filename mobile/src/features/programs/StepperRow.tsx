import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { NumberField } from "./NumberField";

type StepperRowProps = {
  label: string;
  value: number | null;
  restingText?: string;
  placeholder?: string;
  isDecimal?: boolean;
  isLast?: boolean;
  onStep: (direction: 1 | -1) => void;
  onType: (value: number | null) => void;
};

/** Label, −, the number (tap it to type), +. */
export function StepperRow({
  label,
  value,
  restingText,
  placeholder,
  isDecimal,
  isLast = false,
  onStep,
  onType,
}: StepperRowProps) {
  const spokenLabel = label.toLowerCase();

  // Leaves the field first, or it would go on showing the number typed in it.
  const step = (direction: 1 | -1) => {
    Keyboard.dismiss();
    onStep(direction);
  };

  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <AppText tone="heading" style={styles.label}>
        {label}
      </AppText>
      <StepButton sign="−" accessibilityLabel={`Meno ${spokenLabel}`} onPress={() => step(-1)} />
      <View style={styles.field}>
        <NumberField
          value={value}
          restingText={restingText}
          placeholder={placeholder}
          isDecimal={isDecimal}
          accessibilityLabel={label}
          onChange={onType}
        />
      </View>
      <StepButton sign="+" accessibilityLabel={`Più ${spokenLabel}`} onPress={() => step(1)} />
    </View>
  );
}

type StepButtonProps = {
  sign: string;
  accessibilityLabel: string;
  onPress: () => void;
};

function StepButton({ sign, accessibilityLabel, onPress }: StepButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <AppText style={styles.sign}>{sign}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 62,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: {
    flex: 1,
    fontWeight: "700",
  },
  field: {
    width: 96,
  },
  button: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.accentBg,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  sign: {
    color: colors.accentText,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "700",
    marginHorizontal: spacing.xs,
  },
});
