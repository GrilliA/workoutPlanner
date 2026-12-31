import type { WorkoutSession } from "../../api";

/**
 * The last completed session of the same workout day, before the current one.
 * Another day of the plan has other exercises, so it says nothing about today.
 */
export function findPreviousSession(
  sessions: readonly WorkoutSession[],
  current: WorkoutSession,
): WorkoutSession | null {
  const currentDayId = current.workoutDayId ?? null;
  const earlierSessions = sessions.filter(
    (session) =>
      session.id !== current.id &&
      session.status === "completed" &&
      (session.workoutDayId ?? null) === currentDayId &&
      session.startedAt < current.startedAt,
  );
  const newestFirst = [...earlierSessions].sort(
    (a, b) => b.startedAt.getTime() - a.startedAt.getTime(),
  );

  return newestFirst[0] ?? null;
}
