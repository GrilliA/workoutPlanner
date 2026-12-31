import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, TAB_BAR_MIN_BOTTOM_OFFSET } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { useKeyboardVisible } from "../../utils/useKeyboardVisible";

type SessionActionBarProps = {
  label: string;
  /** What the tap saves, under the label: "82.5 kg × 8". */
  detail?: string;
  onPress: () => void;
};

/** The one main action of the session, always in reach below the exercise. */
export function SessionActionBar({ label, detail, onPress }: SessionActionBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  // With the keyboard open there is no room for both the field and the bar.
  if (keyboardVisible) {
    return null;
  }

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: Math.max(insets.bottom, TAB_BAR_MIN_BOTTOM_OFFSET) },
      ]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={detail ? `${label}: ${detail}` : label}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <AppText style={styles.label}>{label}</AppText>
        {detail ? <AppText style={styles.detail}>{detail}</AppText> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    minHeight: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: colors.onAccent,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
  },
  detail: {
    color: colors.onAccent,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "600",
  },
});
