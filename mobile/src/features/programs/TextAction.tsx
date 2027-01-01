import { Pressable, StyleSheet } from "react-native";
import { AppText } from "../../components";
import { spacing } from "../../theme";

type TextActionProps = {
  label: string;
  onPress: () => void;
  tone?: "accent" | "danger";
  accessibilityLabel?: string;
};

/** A secondary action written as a word, with a full-size touch area. */
export function TextAction({
  label,
  onPress,
  tone = "accent",
  accessibilityLabel,
}: TextActionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <AppText tone={tone} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  action: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
  },
});
