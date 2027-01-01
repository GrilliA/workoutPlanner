import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { workoutDayWeekdays, workoutDays, workoutScheduleOverrides } from "../../../db/schema";
import { listWorkoutDaysForWorkout } from "../../programs";
import { addRomeDays, getRomeWeekday, toRomeDateKey, type Weekday } from "../../../utils/romeCalendar";
import { pickWorkoutDayForDate, type ResolvedWorkoutDay } from "./workoutSchedule";

export async function resolveWorkoutDayForDate(
  workoutId: number,
  userId: number,
  date: Date = new Date(),
): Promise<ResolvedWorkoutDay | null> {
  const dateKey = toRomeDateKey(date);

  const [override] = await db
    .select({
      workoutDayId: workoutScheduleOverrides.workoutDayId,
      workoutDayName: workoutDays.name,
    })
    .from(workoutScheduleOverrides)
    .innerJoin(workoutDays, eq(workoutScheduleOverrides.workoutDayId, workoutDays.id))
    .where(
      and(
        eq(workoutScheduleOverrides.userId, userId),
        eq(workoutScheduleOverrides.workoutId, workoutId),
        eq(workoutScheduleOverrides.scheduledDate, dateKey),
        isNull(workoutDays.archivedAt),
      ),
    );

  if (override) {
    return {
      workoutDayId: override.workoutDayId,
      workoutDayName: override.workoutDayName,
      source: "override",
    };
  }

  const weekday = getRomeWeekday(date);

  const [scheduled] = await db
    .select({
      workoutDayId: workoutDays.id,
      workoutDayName: workoutDays.name,
    })
    .from(workoutDayWeekdays)
    .innerJoin(workoutDays, eq(workoutDayWeekdays.workoutDayId, workoutDays.id))
    .where(
      and(eq(workoutDays.workoutId, workoutId), eq(workoutDayWeekdays.weekday, weekday)),
    )
    .orderBy(asc(workoutDays.sortOrder), asc(workoutDays.id))
    .limit(1);

  if (!scheduled) {
    const days = await listWorkoutDaysForWorkout(workoutId);

    if (days.length === 1) {
      return {
        workoutDayId: days[0].id,
        workoutDayName: days[0].name,
        source: "default",
      };
    }

    return null;
  }

  return {
    workoutDayId: scheduled.workoutDayId,
    workoutDayName: scheduled.workoutDayName,
    source: "schedule",
  };
}

export async function resolveWorkoutDaysForWeek(
  workoutId: number,
  userId: number,
  fromDateKey: string,
): Promise<
  { date: string; weekday: Weekday; resolved: ResolvedWorkoutDay | null }[]
> {
  const dateKeys = Array.from({ length: 7 }, (_, index) =>
    addRomeDays(fromDateKey, index),
  );

  const [overrides, weekdayDays, days] = await Promise.all([
    db
      .select({
        scheduledDate: workoutScheduleOverrides.scheduledDate,
        workoutDayId: workoutScheduleOverrides.workoutDayId,
        workoutDayName: workoutDays.name,
      })
      .from(workoutScheduleOverrides)
      .innerJoin(
        workoutDays,
        eq(workoutScheduleOverrides.workoutDayId, workoutDays.id),
      )
      .where(
        and(
          eq(workoutScheduleOverrides.userId, userId),
          eq(workoutScheduleOverrides.workoutId, workoutId),
          inArray(workoutScheduleOverrides.scheduledDate, dateKeys),
          isNull(workoutDays.archivedAt),
        ),
      ),
    db
      .select({
        weekday: workoutDayWeekdays.weekday,
        workoutDayId: workoutDays.id,
        workoutDayName: workoutDays.name,
        sortOrder: workoutDays.sortOrder,
      })
      .from(workoutDayWeekdays)
      .innerJoin(workoutDays, eq(workoutDayWeekdays.workoutDayId, workoutDays.id))
      .where(eq(workoutDays.workoutId, workoutId)),
    listWorkoutDaysForWorkout(workoutId),
  ]);

  return dateKeys.map((dateKey) => {
    const weekday = getRomeWeekday(new Date(`${dateKey}T12:00:00Z`));
    const resolved = pickWorkoutDayForDate({
      dateKey,
      weekday,
      overrides,
      weekdayDays,
      days,
    });

    return { date: dateKey, weekday, resolved };
  });
}

export async function upsertScheduleOverride(
  userId: number,
  workoutId: number,
  scheduledDate: string,
  workoutDayId: number,
): Promise<void> {
  await db
    .insert(workoutScheduleOverrides)
    .values({
      userId,
      workoutId,
      scheduledDate,
      workoutDayId,
    })
    .onConflictDoUpdate({
      target: [
        workoutScheduleOverrides.userId,
        workoutScheduleOverrides.workoutId,
        workoutScheduleOverrides.scheduledDate,
      ],
      set: { workoutDayId },
    });
}

export async function deleteScheduleOverride(
  userId: number,
  workoutId: number,
  scheduledDate: string,
): Promise<boolean> {
  const deleted = await db
    .delete(workoutScheduleOverrides)
    .where(
      and(
        eq(workoutScheduleOverrides.userId, userId),
        eq(workoutScheduleOverrides.workoutId, workoutId),
        eq(workoutScheduleOverrides.scheduledDate, scheduledDate),
      ),
    )
    .returning({ id: workoutScheduleOverrides.id });

  return deleted.length > 0;
}

/** Account deletion step. */
export async function deleteScheduleOverridesOfUser(tx: Tx, userId: number): Promise<void> {
  await tx.delete(workoutScheduleOverrides).where(eq(workoutScheduleOverrides.userId, userId));
}
