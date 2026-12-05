// Per-session totals, shared by the history and by analytics.

const MS_PER_MINUTE = 60_000;

export type LoggedSetRow = {
  weightKg: number | null;
  reps: number;
};

export type RecentSessionSummary = {
  sessionId: number;
  workoutId: number;
  workoutName: string;
  completedAt: Date;
  durationMin: number;
  volumeKg: number;
};

export const computeSessionVolumeKg = (sets: LoggedSetRow[]): number =>
  sets.reduce((total, set) => {
    if (set.weightKg === null || set.weightKg <= 0) {
      return total;
    }

    return total + set.weightKg * set.reps;
  }, 0);

export const computeSessionDurationMin = (
  startedAt: Date,
  completedAt: Date | null,
): number => {
  if (!completedAt) {
    return 0;
  }

  const elapsedMs = completedAt.getTime() - startedAt.getTime();

  if (elapsedMs <= 0) {
    return 0;
  }

  return Math.max(1, Math.round(elapsedMs / MS_PER_MINUTE));
};

export type SessionSetsGroup = {
  sessionId: number;
  sets: LoggedSetRow[];
};

export const groupLoggedSetsBySession = (
  sets: { sessionId: number; weightKg: number | null; reps: number }[],
): SessionSetsGroup[] =>
  Object.entries(
    sets.reduce<Record<number, LoggedSetRow[]>>(
      (groups, set) => ({
        ...groups,
        [set.sessionId]: [
          ...(groups[set.sessionId] ?? []),
          { weightKg: set.weightKg, reps: set.reps },
        ],
      }),
      {},
    ),
  ).map(([sessionId, sessionSets]) => ({
    sessionId: Number(sessionId),
    sets: sessionSets,
  }));


export const DEFAULT_SESSION_HISTORY_PAGE = 1;
export const DEFAULT_SESSION_HISTORY_LIMIT = 10;
export const MAX_SESSION_HISTORY_LIMIT = 50;

export type SessionHistoryQuery = {
  page: number;
  limit: number;
};

export type SessionHistoryPage = {
  items: RecentSessionSummary[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type CompletedSessionRow = {
  sessionId: number;
  workoutId: number;
  workoutName: string;
  startedAt: Date;
  completedAt: Date;
};

export const parseSessionHistoryPage = (value: unknown): number => {
  if (value === undefined) {
    return DEFAULT_SESSION_HISTORY_PAGE;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return DEFAULT_SESSION_HISTORY_PAGE;
  }

  return parsed;
};

export const parseSessionHistoryLimit = (value: unknown): number => {
  if (value === undefined) {
    return DEFAULT_SESSION_HISTORY_LIMIT;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return DEFAULT_SESSION_HISTORY_LIMIT;
  }

  return Math.min(parsed, MAX_SESSION_HISTORY_LIMIT);
};

export const mapCompletedSessionsToHistoryItems = (
  sessions: CompletedSessionRow[],
  sets: { sessionId: number; weightKg: number | null; reps: number }[],
): RecentSessionSummary[] => {
  const setsBySession = groupLoggedSetsBySession(sets);

  return [...sessions]
    .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
    .map((session) => {
      const sessionSets =
        setsBySession.find((group) => group.sessionId === session.sessionId)?.sets ?? [];

      return {
        sessionId: session.sessionId,
        workoutId: session.workoutId,
        workoutName: session.workoutName,
        completedAt: session.completedAt,
        durationMin: computeSessionDurationMin(session.startedAt, session.completedAt),
        volumeKg: computeSessionVolumeKg(sessionSets),
      };
    });
};

export const buildSessionHistoryPage = (
  sessions: CompletedSessionRow[],
  sets: { sessionId: number; weightKg: number | null; reps: number }[],
  query: SessionHistoryQuery,
): SessionHistoryPage => {
  const sortedItems = mapCompletedSessionsToHistoryItems(sessions, sets);
  const total = sortedItems.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
  const offset = (query.page - 1) * query.limit;
  const items = sortedItems.slice(offset, offset + query.limit);

  return {
    items,
    page: query.page,
    limit: query.limit,
    total,
    totalPages,
  };
};
