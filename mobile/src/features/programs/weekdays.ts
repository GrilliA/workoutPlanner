/** Monday = 0 … Sunday = 6 (Europe/Rome, same as BE). */
export const WEEKDAY_LABELS_SHORT = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"] as const;

export const WEEKDAY_NAMES = [
  "lunedì",
  "martedì",
  "mercoledì",
  "giovedì",
  "venerdì",
  "sabato",
  "domenica",
] as const;

/** "Lun · Gio", "Ogni giorno", or "Quando vuoi" with no fixed day. */
export function describeWeekdays(weekdays: readonly number[]): string {
  if (weekdays.length === 0) {
    return "Quando vuoi";
  }
  if (weekdays.length === WEEKDAY_LABELS_SHORT.length) {
    return "Ogni giorno";
  }

  const sortedWeekdays = [...weekdays].sort((a, b) => a - b);
  return sortedWeekdays.map((weekday) => WEEKDAY_LABELS_SHORT[weekday] ?? "").join(" · ");
}
