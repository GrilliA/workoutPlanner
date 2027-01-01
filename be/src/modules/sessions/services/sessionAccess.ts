import { and, asc, eq, exists, gt, isNull, lte, or, sql } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { exercises, loggedSets, workoutDays, workouts, workoutSessions } from "../../../db/schema";

export async function findSessionForUser(
  sessionId: number,
  userId: number,
): Promise<typeof workoutSessions.$inferSelect | null> {
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)));

  return session ?? null;
}

export async function findActiveSessionForUser(
  userId: number,
): Promise<typeof workoutSessions.$inferSelect | null> {
  const [session] = await db
    .select()
    .from(workoutSessions)
    .where(
      and(eq(workoutSessions.userId, userId), eq(workoutSessions.status, "in_progress")),
    );

  return session ?? null;
}

export async function findExerciseInWorkout(
  exerciseId: number,
  workoutId: number,
  workoutDayId?: number | null,
): Promise<typeof exercises.$inferSelect | null> {
  const conditions = [eq(exercises.id, exerciseId), eq(exercises.workoutId, workoutId)];

  if (workoutDayId != null) {
    conditions.push(
      or(eq(exercises.workoutDayId, workoutDayId), isNull(exercises.workoutDayId))!,
    );
  }

  const [exercise] = await db
    .select()
    .from(exercises)
    .where(and(...conditions));

  return exercise ?? null;
}

/**
 * The list of exercises of a session as the program was when it started, plus
 * any other one with sets in it. A program edited later must not take exercises,
 * and their sets, out of a past session. Prescribed sets and notes are the
 * current ones.
 */
export async function listExercisesOfSession(
  session: typeof workoutSessions.$inferSelect,
): Promise<(typeof exercises.$inferSelect)[]> {
  const belongsToSession =
    session.workoutDayId === null
      ? eq(exercises.workoutId, session.workoutId)
      : eq(exercises.workoutDayId, session.workoutDayId);
  const wasNotArchivedYet = or(
    isNull(exercises.archivedAt),
    gt(exercises.archivedAt, session.startedAt),
  );
  const wasAlreadyThere = or(
    isNull(exercises.createdAt),
    lte(exercises.createdAt, session.startedAt),
  );

  const hasSetsInSession = exists(
    db
      .select({ id: loggedSets.id })
      .from(loggedSets)
      .where(and(eq(loggedSets.sessionId, session.id), eq(loggedSets.exerciseId, exercises.id))),
  );

  return db
    .select()
    .from(exercises)
    .where(or(and(belongsToSession, wasNotArchivedYet, wasAlreadyThere), hasSetsInSession))
    .orderBy(asc(exercises.workoutDayId), asc(exercises.sortOrder), asc(exercises.id));
}

export async function findLoggedSetForSession(
  setId: number,
  sessionId: number,
): Promise<typeof loggedSets.$inferSelect | null> {
  const [set] = await db
    .select()
    .from(loggedSets)
    .where(and(eq(loggedSets.id, setId), eq(loggedSets.sessionId, sessionId)));

  return set ?? null;
}

/**
 * Starts the session only if the day is still in the program. The lock on the
 * program makes it wait for a save in progress, which may be taking the day out.
 */
export async function insertSessionOfActiveDay(input: {
  workoutId: number;
  workoutDayId: number;
  userId: number;
}): Promise<typeof workoutSessions.$inferSelect | null> {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: workouts.id })
      .from(workouts)
      .where(eq(workouts.id, input.workoutId))
      .for("share");
    const [activeDay] = await tx
      .select({ id: workoutDays.id })
      .from(workoutDays)
      .where(and(eq(workoutDays.id, input.workoutDayId), isNull(workoutDays.archivedAt)));

    if (!activeDay) {
      return null;
    }

    const [created] = await tx
      .insert(workoutSessions)
      .values({ ...input, startedAt: sql`clock_timestamp()` })
      .returning();
    return created;
  });
}

/** Account deletion step. The logged sets go with their session. */
export async function deleteSessionsOfUser(tx: Tx, userId: number): Promise<void> {
  await tx.delete(workoutSessions).where(eq(workoutSessions.userId, userId));
}
