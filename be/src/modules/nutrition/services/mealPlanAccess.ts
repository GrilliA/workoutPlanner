import { and, asc, between, eq, inArray, notInArray } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { isUniqueViolation } from "../../../db/errors";
import {
  coachAthletes,
  mealLogs,
  mealPlanItems,
  mealPlanMeals,
  mealPlans,
  mealTags,
} from "../../../db/schema";
import type { Failure, Reader, Result } from "./accessResult";
import { dailyAdherence } from "./mealPlan";
import {
  findForeignMealPlanId,
  type MealInput,
  type MealLogInput,
  type MealLogKey,
  type MealLogsQuery,
  type MealPlanInput,
  sentIds,
  type SavedMealIds,
  usesUnavailableMealTag,
} from "./mealPlanValidation";
import { MEAL_TAG_NOT_FOUND, readMealTagsOfCoach } from "./mealTagAccess";

type MealPlanRow = typeof mealPlans.$inferSelect;
/** A stored meal with the name of its tag: the meal has no name of its own. */
type MealRow = {
  id: number;
  tagId: number;
  name: string;
  timeOfDay: string | null;
  notes: string | null;
  position: number;
};
type ItemRow = typeof mealPlanItems.$inferSelect;
type MealLogRow = typeof mealLogs.$inferSelect;

const CLIENT_NOT_FOUND: Failure = { ok: false, status: 404, error: "Client not found" };
const MEAL_PLAN_NOT_FOUND: Failure = { ok: false, status: 404, error: "Meal plan not found" };
const MEAL_NOT_FOUND: Failure = { ok: false, status: 404, error: "Meal not found" };

const isOfCoachAndAthlete = (coachId: number, athleteId: number) =>
  and(eq(mealPlans.coachId, coachId), eq(mealPlans.athleteId, athleteId));

// `coachId` and the parent ids stay inside: the contract does not expose them.
const toMealPlan = (plan: MealPlanRow, meals: MealRow[], items: ItemRow[]) => ({
  id: plan.id,
  athleteId: plan.athleteId,
  isActive: plan.isActive,
  notes: plan.notes,
  meals: meals.map((meal) => ({
    id: meal.id,
    tagId: meal.tagId,
    name: meal.name,
    timeOfDay: meal.timeOfDay,
    notes: meal.notes,
    position: meal.position,
    items: items
      .filter((item) => item.mealId === meal.id)
      .map((item) => ({
        id: item.id,
        food: item.food,
        quantity: item.quantity,
        position: item.position,
      })),
  })),
  createdAt: plan.createdAt,
  updatedAt: plan.updatedAt,
});

type MealPlanResponse = ReturnType<typeof toMealPlan>;

/** The plan's meals with their tag names, in position order; the id breaks a tie, as `nextMealId` does. */
const readMealsOfPlan = (reader: Reader, planId: number): Promise<MealRow[]> =>
  reader
    .select({
      id: mealPlanMeals.id,
      tagId: mealPlanMeals.tagId,
      name: mealTags.name,
      timeOfDay: mealPlanMeals.timeOfDay,
      notes: mealPlanMeals.notes,
      position: mealPlanMeals.position,
    })
    .from(mealPlanMeals)
    .innerJoin(mealTags, eq(mealTags.id, mealPlanMeals.tagId))
    .where(eq(mealPlanMeals.mealPlanId, planId))
    .orderBy(asc(mealPlanMeals.position), asc(mealPlanMeals.id));

/** Meals and items in position order. */
const buildMealPlan = async (reader: Reader, plan: MealPlanRow): Promise<MealPlanResponse> => {
  const meals = await readMealsOfPlan(reader, plan.id);
  const mealIds = meals.map((meal) => meal.id);

  if (mealIds.length === 0) {
    return toMealPlan(plan, meals, []);
  }

  const items = await reader
    .select()
    .from(mealPlanItems)
    .where(inArray(mealPlanItems.mealId, mealIds))
    .orderBy(asc(mealPlanItems.position), asc(mealPlanItems.id));

  return toMealPlan(plan, meals, items);
};

export const loadMealPlan = async (
  coachId: number,
  athleteId: number,
): Promise<MealPlanResponse | null> => {
  const [plan] = await db.select().from(mealPlans).where(isOfCoachAndAthlete(coachId, athleteId));

  if (!plan) {
    return null;
  }

  return buildMealPlan(db, plan);
};

/**
 * The link first, shared, then the plan, exclusive: the same order as unlinking, which locks
 * the link and then deletes the plan through the cascade. A save and an unlink at once never
 * leave a plan behind for an ex client.
 */
const lockMealPlan = async (
  tx: Tx,
  coachId: number,
  athleteId: number,
): Promise<Result<MealPlanRow | null>> => {
  const [link] = await tx
    .select({ id: coachAthletes.id })
    .from(coachAthletes)
    .where(and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)))
    .for("share");

  if (!link) {
    return CLIENT_NOT_FOUND;
  }

  const [plan] = await tx
    .select()
    .from(mealPlans)
    .where(isOfCoachAndAthlete(coachId, athleteId))
    .for("update");

  return { ok: true, value: plan ?? null };
};

const listSavedMealIds = async (tx: Tx, plan: MealPlanRow | null): Promise<SavedMealIds[]> => {
  if (plan === null) {
    return [];
  }

  const meals = await tx
    .select({ id: mealPlanMeals.id, tagId: mealPlanMeals.tagId })
    .from(mealPlanMeals)
    .where(eq(mealPlanMeals.mealPlanId, plan.id));
  const mealIds = meals.map((meal) => meal.id);

  if (mealIds.length === 0) {
    return [];
  }

  const items = await tx
    .select({ id: mealPlanItems.id, mealId: mealPlanItems.mealId })
    .from(mealPlanItems)
    .where(inArray(mealPlanItems.mealId, mealIds));

  return meals.map((meal) => ({
    id: meal.id,
    tagId: meal.tagId,
    itemIds: items.filter((item) => item.mealId === meal.id).map((item) => item.id),
  }));
};

const writePlanRow = async (
  tx: Tx,
  coachId: number,
  athleteId: number,
  saved: MealPlanRow | null,
  notes: string | null,
): Promise<MealPlanRow> => {
  if (saved === null) {
    const [created] = await tx
      .insert(mealPlans)
      .values({ coachId, athleteId, notes, isActive: true })
      .returning();
    return created;
  }

  const [updated] = await tx
    .update(mealPlans)
    .set({ notes, updatedAt: new Date() })
    .where(eq(mealPlans.id, saved.id))
    .returning();
  return updated;
};

/**
 * Meals and items of this plan whose id the body does not send. Removing a meal sets
 * meal_id to NULL on its logs, which keep the copied meal name.
 */
const deleteUnsentRows = async (tx: Tx, planId: number, input: MealPlanInput) => {
  const keptMealIds = sentIds(input.meals);
  const isOfPlan = eq(mealPlanMeals.mealPlanId, planId);
  const unsentMeals =
    keptMealIds.length === 0 ? isOfPlan : and(isOfPlan, notInArray(mealPlanMeals.id, keptMealIds));

  await tx.delete(mealPlanMeals).where(unsentMeals);

  if (keptMealIds.length === 0) {
    return;
  }

  const keptItemIds = input.meals.flatMap((meal) => sentIds(meal.items));
  const isOfKeptMeal = inArray(mealPlanItems.mealId, keptMealIds);
  const unsentItems =
    keptItemIds.length === 0 ? isOfKeptMeal : and(isOfKeptMeal, notInArray(mealPlanItems.id, keptItemIds));

  await tx.delete(mealPlanItems).where(unsentItems);
};

/** Updates filter on the plan too: an id is never written outside the plan it was checked in. */
const writeMealRow = async (
  tx: Tx,
  plan: MealPlanRow,
  meal: MealInput,
  position: number,
): Promise<number> => {
  const planId = plan.id;
  const fields = { tagId: meal.tagId, timeOfDay: meal.timeOfDay, notes: meal.notes, position };

  if (meal.id === undefined) {
    const [created] = await tx
      .insert(mealPlanMeals)
      .values({ mealPlanId: planId, coachId: plan.coachId, ...fields })
      .returning({ id: mealPlanMeals.id });
    return created.id;
  }

  await tx
    .update(mealPlanMeals)
    .set(fields)
    .where(and(eq(mealPlanMeals.id, meal.id), eq(mealPlanMeals.mealPlanId, planId)));
  return meal.id;
};

const writeItemRows = async (tx: Tx, mealId: number, meal: MealInput) => {
  const positionedItems = meal.items.map((item, position) => ({
    id: item.id,
    fields: { food: item.food, quantity: item.quantity, position },
  }));
  const sentItems = positionedItems.flatMap((item) =>
    item.id === undefined ? [] : [{ id: item.id, fields: item.fields }],
  );
  const newItems = positionedItems
    .filter((item) => item.id === undefined)
    .map((item) => ({ mealId, ...item.fields }));

  for (const item of sentItems) {
    await tx
      .update(mealPlanItems)
      .set(item.fields)
      .where(and(eq(mealPlanItems.id, item.id), eq(mealPlanItems.mealId, mealId)));
  }

  if (newItems.length > 0) {
    await tx.insert(mealPlanItems).values(newItems);
  }
};

type SavedMealPlan = { isCreated: boolean; mealPlan: MealPlanResponse };

/**
 * Replaces the plan with the body in one transaction: a sent id updates its row, a missing id
 * creates one, a stored id not sent is removed. Ids are checked against the locked plan first,
 * then the tags: each must be the coach's, and an archived one only where the plan had it.
 */
export const saveMealPlan = async (
  coachId: number,
  athleteId: number,
  input: MealPlanInput,
): Promise<Result<SavedMealPlan>> => {
  try {
    return await db.transaction(async (tx): Promise<Result<SavedMealPlan>> => {
      const locked = await lockMealPlan(tx, coachId, athleteId);

      if (!locked.ok) {
        return locked;
      }

      const savedMealIds = await listSavedMealIds(tx, locked.value);
      const foreignIdError = findForeignMealPlanId(input, savedMealIds);

      if (foreignIdError !== null) {
        return { ok: false, status: 404, error: foreignIdError };
      }

      const sentTagIds = input.meals.map((meal) => meal.tagId);
      const coachTags = await readMealTagsOfCoach(tx, coachId, sentTagIds);
      const storedTagIds = savedMealIds.map((meal) => meal.tagId);

      if (usesUnavailableMealTag({ sentTagIds, storedTagIds, coachTags })) {
        return MEAL_TAG_NOT_FOUND;
      }

      const plan = await writePlanRow(tx, coachId, athleteId, locked.value, input.notes);
      await deleteUnsentRows(tx, plan.id, input);

      for (const [position, meal] of input.meals.entries()) {
        const mealId = await writeMealRow(tx, plan, meal, position);
        await writeItemRows(tx, mealId, meal);
      }

      const mealPlan = await buildMealPlan(tx, plan);

      return { ok: true, value: { isCreated: locked.value === null, mealPlan } };
    });
  } catch (error) {
    // Two first saves at once: the lock finds no row to wait on, the unique pair stops the second.
    if (isUniqueViolation(error)) {
      return { ok: false, status: 409, error: "Meal plan already exists" };
    }

    throw error;
  }
};

/** Null when the pair has no plan. Setting the same value again is fine: only updatedAt moves. */
export const setMealPlanActive = async (
  coachId: number,
  athleteId: number,
  isActive: boolean,
): Promise<MealPlanResponse | null> =>
  db.transaction(async (tx) => {
    const [plan] = await tx
      .update(mealPlans)
      .set({ isActive, updatedAt: new Date() })
      .where(isOfCoachAndAthlete(coachId, athleteId))
      .returning();

    if (!plan) {
      return null;
    }

    return buildMealPlan(tx, plan);
  });

/** One row per day of the range, against the meals the plan has now; no plan → all zero. */
export const loadMealDayAdherence = async (
  coachId: number,
  athleteId: number,
  query: MealLogsQuery,
) => {
  const [plan] = await db
    .select({ id: mealPlans.id })
    .from(mealPlans)
    .where(isOfCoachAndAthlete(coachId, athleteId));

  if (!plan) {
    return dailyAdherence({ from: query.from, to: query.to, mealIds: [], logs: [] });
  }

  const [meals, logs] = await Promise.all([
    db.select({ id: mealPlanMeals.id }).from(mealPlanMeals).where(eq(mealPlanMeals.mealPlanId, plan.id)),
    db
      .select({ mealId: mealLogs.mealId, date: mealLogs.date, status: mealLogs.status })
      .from(mealLogs)
      .where(and(eq(mealLogs.mealPlanId, plan.id), between(mealLogs.date, query.from, query.to))),
  ]);

  return dailyAdherence({
    from: query.from,
    to: query.to,
    mealIds: meals.map((meal) => meal.id),
    logs,
  });
};

// The ids of the plan and of the athlete stay inside: the athlete knows both already.
const toMealLog = (log: MealLogRow) => ({
  mealId: log.mealId,
  mealName: log.mealName,
  date: log.date,
  status: log.status,
  note: log.note,
  updatedAt: log.updatedAt,
});

type MealLogResponse = ReturnType<typeof toMealLog>;

/**
 * The pair's plan when it is active, else null: the athlete only follows an active plan.
 * The reads after this one take no snapshot with it; if the coach saves in between, the
 * answer mixes an older `updatedAt` with newer meals, and the client reads again next time.
 */
const findActiveMealPlan = async (coachId: number, athleteId: number): Promise<MealPlanRow | null> => {
  const [plan] = await db.select().from(mealPlans).where(isOfCoachAndAthlete(coachId, athleteId));

  if (!plan || !plan.isActive) {
    return null;
  }

  return plan;
};

const readLogsOfDay = async (plan: MealPlanRow, date: string): Promise<MealLogResponse[]> => {
  const logs = await db
    .select()
    .from(mealLogs)
    .where(
      and(
        eq(mealLogs.mealPlanId, plan.id),
        eq(mealLogs.athleteId, plan.athleteId),
        eq(mealLogs.date, date),
      ),
    );

  return logs.map(toMealLog);
};

/** The whole active plan of the pair (items too) with the athlete's logs of `date`, for the today screen. */
export const loadActiveMealPlanDay = async (coachId: number, athleteId: number, date: string) => {
  const plan = await findActiveMealPlan(coachId, athleteId);

  if (plan === null) {
    return null;
  }

  const [mealPlan, logs] = await Promise.all([buildMealPlan(db, plan), readLogsOfDay(plan, date)]);

  return { mealPlan, logs };
};

/**
 * The same day as `loadActiveMealPlanDay` without the items: the home reads it on every open
 * and only needs the meals' order, names and times.
 */
export const loadActiveMealPlanSummary = async (coachId: number, athleteId: number, date: string) => {
  const plan = await findActiveMealPlan(coachId, athleteId);

  if (plan === null) {
    return null;
  }

  const [meals, logs] = await Promise.all([readMealsOfPlan(db, plan.id), readLogsOfDay(plan, date)]);

  return { mealPlan: { id: plan.id, updatedAt: plan.updatedAt, meals }, logs };
};

/**
 * The athlete's link, shared, then the plan of that coach, shared: the same order as the
 * coach's save (link shared, plan exclusive) and as unlinking (link exclusive, then the
 * cascade). So a log write waits for a save that removes its meal or turns the plan off,
 * and for an unlink, and then sees their result: never a log for a meal already gone.
 * Null when the athlete has no coach, no plan or an inactive plan: nothing to log against.
 */
const lockActiveMealPlanOfAthlete = async (tx: Tx, athleteId: number): Promise<MealPlanRow | null> => {
  const [link] = await tx
    .select({ coachId: coachAthletes.coachId })
    .from(coachAthletes)
    .where(eq(coachAthletes.athleteId, athleteId))
    .for("share");

  if (!link) {
    return null;
  }

  const [plan] = await tx
    .select()
    .from(mealPlans)
    .where(isOfCoachAndAthlete(link.coachId, athleteId))
    .for("share");

  if (!plan || !plan.isActive) {
    return null;
  }

  return plan;
};

/**
 * Writes the athlete's log for one meal and day, or replaces it: the unique
 * (athlete, date, meal) turns a repeated or concurrent write into an update of the same row.
 * The meal must be in the athlete's active plan; another plan's meal and a missing one get
 * the same 404. The tag name is copied now, so a later rename leaves the log as it was.
 */
export const saveMealLog = async (
  athleteId: number,
  input: MealLogInput,
): Promise<Result<MealLogResponse>> =>
  db.transaction(async (tx): Promise<Result<MealLogResponse>> => {
    const plan = await lockActiveMealPlanOfAthlete(tx, athleteId);

    if (plan === null) {
      return MEAL_PLAN_NOT_FOUND;
    }

    const [meal] = await tx
      .select({ name: mealTags.name })
      .from(mealPlanMeals)
      .innerJoin(mealTags, eq(mealTags.id, mealPlanMeals.tagId))
      .where(and(eq(mealPlanMeals.id, input.mealId), eq(mealPlanMeals.mealPlanId, plan.id)));

    if (!meal) {
      return MEAL_NOT_FOUND;
    }

    const writtenAt = new Date();
    const fields = { mealName: meal.name, status: input.status, note: input.note, updatedAt: writtenAt };
    const [log] = await tx
      .insert(mealLogs)
      .values({ athleteId, mealPlanId: plan.id, mealId: input.mealId, date: input.date, ...fields })
      .onConflictDoUpdate({
        target: [mealLogs.athleteId, mealLogs.date, mealLogs.mealId],
        set: fields,
      })
      .returning();

    return { ok: true, value: toMealLog(log) };
  });

/**
 * Removes the athlete's log for one meal and day, if there is one: undoing twice is fine.
 * Needs an active plan, like the write; a meal of another plan matches no log.
 */
export const deleteMealLog = async (athleteId: number, key: MealLogKey): Promise<Failure | null> =>
  db.transaction(async (tx) => {
    const plan = await lockActiveMealPlanOfAthlete(tx, athleteId);

    if (plan === null) {
      return MEAL_PLAN_NOT_FOUND;
    }

    await tx
      .delete(mealLogs)
      .where(
        and(
          eq(mealLogs.athleteId, athleteId),
          eq(mealLogs.mealPlanId, plan.id),
          eq(mealLogs.mealId, key.mealId),
          eq(mealLogs.date, key.date),
        ),
      );

    return null;
  });
