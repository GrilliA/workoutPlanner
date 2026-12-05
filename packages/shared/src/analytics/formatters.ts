// Range options and number/date labels of the analytics screens, the same on web and mobile.

// Same union as the stats contract (`StatsRange` in each app's schemas).
export type StatsRange = "4w" | "12w" | "52w";

type StatsRangeOption = {
  range: StatsRange;
  label: string;
  periodLabel: string;
};

// A non-empty tuple, so the first option is the fallback without a non-null assertion.
export const STATS_RANGE_OPTIONS: readonly [StatsRangeOption, ...StatsRangeOption[]] = [
  { range: "4w", label: "4 settimane", periodLabel: "ultime 4 settimane" },
  { range: "12w", label: "12 settimane", periodLabel: "ultime 12 settimane" },
  { range: "52w", label: "1 anno", periodLabel: "ultimo anno" },
];

export const getRangeOption = (range: StatsRange): StatsRangeOption =>
  STATS_RANGE_OPTIONS.find((option) => option.range === range) ?? STATS_RANGE_OPTIONS[0];

export const formatInteger = (value: number): string =>
  value.toLocaleString("it-IT", { maximumFractionDigits: 0 });

export const formatDateKeyLabel = (dateKey: string | null): string => {
  if (!dateKey) {
    return "Mai";
  }

  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return date.toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

export const formatPeriodBounds = (from: string, to: string): string =>
  `${formatDateKeyLabel(from)} – ${formatDateKeyLabel(to)}`;

export const formatKg = (value: number): string => {
  if (value >= 1000) {
    return `${(value / 1000).toLocaleString("it-IT", { maximumFractionDigits: 1 })} t`;
  }

  return `${formatInteger(Math.round(value))} kg`;
};
