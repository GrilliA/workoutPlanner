import { formatInteger, formatKg, type StatsRange } from "./formatters";

type WeeklyChartBar = {
  label: string;
  sessionValue: number;
  volumeValue: number;
  showLabel: boolean;
  /** The week in progress: the last bar, drawn orange. */
  isCurrent: boolean;
  accessibilityLabel: string;
};

export type WeeklyChartModel = {
  bars: WeeklyChartBar[];
  summary: string;
  volumeSummary: string;
  maxSessionValue: number;
  chartWidth: number;
  barWidth: number;
  barGap: number;
  scrollable: boolean;
  hasVolume: boolean;
};

const BAR_WIDTH = 28;
const BAR_GAP = 6;
const SCROLL_THRESHOLD = 8;

const formatWeekLabel = (weekStart: string): string => {
  const [, month, day] = weekStart.split("-");
  return `${Number(day)}/${Number(month)}`;
};

const labelStrideForRange = (range: StatsRange, barCount: number): number => {
  if (range === "52w") {
    return 4;
  }

  if (range === "12w") {
    return barCount > 8 ? 2 : 1;
  }

  return 1;
};

const shouldShowBarLabel = (index: number, barCount: number, stride: number): boolean => {
  if (barCount <= 1) {
    return true;
  }

  if (index === 0 || index === barCount - 1) {
    return true;
  }

  return index % stride === 0;
};

export const buildWeeklyChart = (
  range: StatsRange,
  weeklySeries: readonly { weekStart: string; sessionCount: number; volumeKg: number }[],
): WeeklyChartModel => {
  const stride = labelStrideForRange(range, weeklySeries.length);
  const lastIndex = weeklySeries.length - 1;

  const bars = weeklySeries.map((week, index) => ({
    label: formatWeekLabel(week.weekStart),
    sessionValue: week.sessionCount,
    volumeValue: week.volumeKg,
    showLabel: shouldShowBarLabel(index, weeklySeries.length, stride),
    isCurrent: index === lastIndex,
    accessibilityLabel: `Settimana dal ${week.weekStart}: ${formatInteger(week.sessionCount)} sessioni`,
  }));

  const totalSessions = bars.reduce((sum, bar) => sum + bar.sessionValue, 0);
  const totalVolume = bars.reduce((sum, bar) => sum + bar.volumeValue, 0);
  const activeWeeks = bars.filter((bar) => bar.sessionValue > 0).length;
  const chartWidth = Math.max(240, bars.length * (BAR_WIDTH + BAR_GAP));
  const hasVolume = totalVolume > 0;

  const summary =
    totalSessions === 0
      ? "Nessuna sessione registrata nel periodo selezionato."
      : `${formatInteger(totalSessions)} sessioni in ${formatInteger(activeWeeks)} settimane attive su ${formatInteger(bars.length)}.`;

  const volumeSummary = hasVolume
    ? `Carico registrato nel periodo: ${formatKg(totalVolume)}.`
    : "Carico registrato non disponibile nel periodo.";

  return {
    bars,
    summary,
    volumeSummary,
    maxSessionValue: Math.max(1, ...bars.map((bar) => bar.sessionValue)),
    chartWidth,
    barWidth: BAR_WIDTH,
    barGap: BAR_GAP,
    scrollable: bars.length > SCROLL_THRESHOLD,
    hasVolume,
  };
};
