import { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, TAB_BAR_MIN_BOTTOM_OFFSET } from "../../components";
import { colors, radii, spacing } from "../../theme";
import { useKeyboardVisible } from "../../utils/useKeyboardVisible";

type SessionActionBarProps = {
  label: string;
  /** What the tap saves, under the label: "82.5 kg × 8". */
  detail?: string;
  /** Read by screen readers in place of `detail`. */
  spokenDetail?: string;
  onPress: () => void;
};

/** The label changes in place after a tap: a double tap must not trigger the next action. */
const DOUBLE_TAP_WINDOW_MS = 600;

/** The one main action of the session, always in reach below the exercise. */
export function SessionActionBar({
  label,
  detail,
  spokenDetail,
  onPress,
}: SessionActionBarProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const lastPressAt = useRef(0);
  const accessibleDetail = spokenDetail ?? detail;
  const restingPadding = Math.max(insets.bottom, TAB_BAR_MIN_BOTTOM_OFFSET);

  const onSinglePress = () => {
    const pressedAt = Date.now();
    const isDoubleTap = pressedAt - lastPressAt.current < DOUBLE_TAP_WINDOW_MS;
    if (isDoubleTap) {
      return;
    }
    lastPressAt.current = pressedAt;
    onPress();
  };

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: keyboardVisible ? spacing.sm : restingPadding },
      ]}
    >
      <Pressable
        onPress={onSinglePress}
        accessibilityRole="button"
        accessibilityLabel={accessibleDetail ? `${label}: ${accessibleDetail}` : label}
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
