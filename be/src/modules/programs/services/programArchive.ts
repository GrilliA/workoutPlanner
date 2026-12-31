import { and, inArray, isNull, sql } from "drizzle-orm";
import type { Tx } from "../../../db";
import { exercises, workoutDays, workoutDayWeekdays } from "../../../db/schema";

/**
 * Exercises and days leave a program by being archived, never deleted: the
 * logged sets and the past sessions point to them.
 */

/** The database clock, the same one that writes `workout_sessions.started_at`. */
const DATABASE_NOW = sql`now()`;

export async function archiveExercises(tx: Tx, exerciseIds: readonly number[]): Promise<void> {
  if (exerciseIds.length === 0) {
    return;
  }

  await tx
    .update(exercises)
    .set({ archivedAt: DATABASE_NOW })
    .where(and(inArray(exercises.id, [...exerciseIds]), isNull(exercises.archivedAt)));
}

/** The weekdays are freed, so another day of the program can take them. */
export async function archiveWorkoutDays(tx: Tx, dayIds: readonly number[]): Promise<void> {
  if (dayIds.length === 0) {
    return;
  }

  const archivedDayIds = [...dayIds];

  await tx
    .update(workoutDays)
    .set({ archivedAt: DATABASE_NOW })
    .where(and(inArray(workoutDays.id, archivedDayIds), isNull(workoutDays.archivedAt)));
  await tx
    .update(exercises)
    .set({ archivedAt: DATABASE_NOW })
    .where(and(inArray(exercises.workoutDayId, archivedDayIds), isNull(exercises.archivedAt)));
  await tx
    .delete(workoutDayWeekdays)
    .where(inArray(workoutDayWeekdays.workoutDayId, archivedDayIds));
}
