import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { fontForWeight } from "../../components";
import { colors, radii } from "../../theme";
import { formatDecimal, parseDecimalInput } from "../../utils/decimalInput";

type NumberFieldProps = {
  value: number | null;
  /** Shown when the field is not in use, "8–12" or "80 kg". The plain number by default. */
  restingText?: string;
  placeholder?: string;
  accessibilityLabel: string;
  /** Called with null when the field is emptied. Never with an invalid number. */
  onChange: (value: number | null) => void;
  isDecimal?: boolean;
  /** White box with a border, for the rows of the single sets. */
  boxed?: boolean;
};

/** A number to type. What is being typed stays as it is until the field is left. */
export function NumberField({
  value,
  restingText,
  placeholder,
  accessibilityLabel,
  onChange,
  isDecimal = false,
  boxed = false,
}: NumberFieldProps) {
  const [typedText, setTypedText] = useState<string | null>(null);
  const plainText = value === null ? "" : formatDecimal(value);
  const style = [styles.input, boxed && styles.boxed];

  const onChangeText = (text: string) => {
    setTypedText(text);
    const number = parseDecimalInput(text);
    const isValid = number === null || Number.isFinite(number);
    if (isValid) {
      onChange(number);
    }
  };

  return (
    <TextInput
      value={typedText ?? restingText ?? plainText}
      placeholder={placeholder}
      placeholderTextColor={colors.text}
      keyboardType={isDecimal ? "decimal-pad" : "number-pad"}
      selectTextOnFocus
      onFocus={() => setTypedText(plainText)}
      onBlur={() => setTypedText(null)}
      onChangeText={onChangeText}
      accessibilityLabel={accessibilityLabel}
      style={[style, fontForWeight(style)]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minWidth: 0,
    height: 46,
    padding: 0,
    color: colors.textHeading,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  boxed: {
    fontSize: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
});
