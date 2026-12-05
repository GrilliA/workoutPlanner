import type { StatsRange } from "@api";
import type { WeeklyChartModel } from "@shared/analytics";

export type AnalyticsKpi = {
  id: string;
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "warning" | "danger" | "accent";
};

export type AlertSignal = {
  kind: "inactive" | "program_expiring";
  label: string;
  detail: string;
};

export type AlertTableRow = {
  athleteId: number;
  athleteLabel: string;
  signals: AlertSignal[];
  sessionsLabel: string;
  lastSessionLabel: string;
  href: string;
};

export type AnalyticsViewModel = {
  range: StatsRange;
  periodLabel: string;
  kpis: AnalyticsKpi[];
  weeklyChart: WeeklyChartModel;
  alertRows: AlertTableRow[];
  isEmpty: boolean;
  hasAlerts: boolean;
};

export type ClientAnalyticsKpi = {
  id: string;
  label: string;
  value: string;
  hint: string;
};

export type ClientExerciseRow = {
  exerciseId: number;
  name: string;
  prLabel: string;
  trendLabel: string;
};

export type ClientAnalyticsViewModel = {
  range: StatsRange;
  periodLabel: string;
  insight: string;
  kpis: ClientAnalyticsKpi[];
  weeklyChart: WeeklyChartModel;
  exercises: ClientExerciseRow[];
  hasData: boolean;
};
