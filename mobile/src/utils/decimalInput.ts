/**
 * A decimal number the user typed: null when empty, NaN when it is not a
 * number from 0 up. An Italian keyboard writes "82,5".
 */
export function parseDecimalInput(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }

  const parsed = Number(trimmed.replace(",", "."));
  return parsed >= 0 ? parsed : Number.NaN;
}

/** 82.5 → "82,5". */
export function formatDecimal(value: number): string {
  return String(value).replace(".", ",");
}
