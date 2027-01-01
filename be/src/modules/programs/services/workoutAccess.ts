import { and, eq, isNull } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { exercises, workouts } from "../../../db/schema";

export async function findWorkoutForUser(
  workoutId: number,
  userId: number,
): Promise<{
  id: number;
  userId: number;
  createdByUserId: number | null;
  isActive: boolean;
} | null> {
  const [workout] = await db
    .select({
      id: workouts.id,
      userId: workouts.userId,
      createdByUserId: workouts.createdByUserId,
      isActive: workouts.isActive,
    })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));

  return workout ?? null;
}

export async function findExerciseForUser(
  exerciseId: number,
  userId: number,
): Promise<typeof exercises.$inferSelect | null> {
  const [row] = await db
    .select({
      id: exercises.id,
      name: exercises.name,
      sets: exercises.sets,
      reps: exercises.reps,
      notes: exercises.notes,
      workoutId: exercises.workoutId,
      workoutDayId: exercises.workoutDayId,
      catalogId: exercises.catalogId,
      sortOrder: exercises.sortOrder,
      createdAt: exercises.createdAt,
      archivedAt: exercises.archivedAt,
    })
    .from(exercises)
    .innerJoin(workouts, eq(exercises.workoutId, workouts.id))
    .where(
      and(
        eq(exercises.id, exerciseId),
        eq(workouts.userId, userId),
        isNull(exercises.archivedAt),
      ),
    );

  return row ?? null;
}

/**
 * Account deletion step. Days, exercises and prescribed sets go with their program. Programs a
 * coach wrote for others stay, without an author, as when the coach's row is deleted.
 */
export async function deleteWorkoutsOfUser(tx: Tx, userId: number): Promise<void> {
  await tx.update(workouts).set({ createdByUserId: null }).where(eq(workouts.createdByUserId, userId));
  await tx.delete(workouts).where(eq(workouts.userId, userId));
}
