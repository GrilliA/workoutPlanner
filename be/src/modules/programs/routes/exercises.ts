import { Router } from "express";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { exercises, workouts } from "../../../db/schema";
import { requireAuth } from "../../../middleware/requireAuth";
import { ensureDefaultWorkoutDay } from "../services/workoutDayAccess";
import {
  createExerciseWithSets,
  enrichExercises,
  parseExerciseBody,
  updateExerciseWithSets,
} from "../services/exerciseAccess";
import { isAthleteEditableProgram } from "../services/programOwnership";
import { findExerciseForUser, findWorkoutForUser } from "../services/workoutAccess";
import { getAuthUser } from "../../../types/auth";
import { hasUnknownCatalogId, UNKNOWN_CATALOG_EXERCISE } from "../../catalog";

import { archiveExercises } from "../services/programArchive";

export const exercisesRouter = Router({ mergeParams: true });

function parseWorkoutId(params: Record<string, string | undefined>) {
  return Number(params.workoutId);
}

async function getWorkoutDefaultRestSec(workoutId: number): Promise<number> {
  const [workout] = await db
    .select({ defaultRestSec: workouts.defaultRestSec })
    .from(workouts)
    .where(eq(workouts.id, workoutId));

  return workout?.defaultRestSec ?? 90;
}

exercisesRouter.get("/", async (req, res) => {
  const workoutId = parseWorkoutId(req.params);

  if (Number.isNaN(workoutId)) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const rows = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.workoutId, workoutId), isNull(exercises.archivedAt)))
    .orderBy(asc(exercises.workoutDayId), asc(exercises.sortOrder), asc(exercises.id));

  res.json(await enrichExercises(rows));
});

exercisesRouter.post("/", async (req, res) => {
  const workoutId = parseWorkoutId(req.params);

  if (Number.isNaN(workoutId)) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const defaultRestSec = await getWorkoutDefaultRestSec(workoutId);
  const parsed = parseExerciseBody(req.body, defaultRestSec);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  if (await hasUnknownCatalogId([parsed.value.catalogId])) {
    res.status(400).json({ error: UNKNOWN_CATALOG_EXERCISE });
    return;
  }

  const created = await createExerciseWithSets({
    name: parsed.value.name,
    workoutId,
    workoutDayId: (await ensureDefaultWorkoutDay(workoutId)).id,
    setPrescriptions: parsed.value.setPrescriptions,
    catalogId: parsed.value.catalogId,
    notes: parsed.value.notes,
  });

  const [enriched] = await enrichExercises([created]);
  res.status(201).json(enriched);
});

export const exerciseByIdRouter = Router();

exerciseByIdRouter.use(requireAuth);

/** Athletes may edit exercises only inside programs they authored themselves. */
exerciseByIdRouter.use(async (req, res, next) => {
  const user = getAuthUser(req);

  if (user.role !== "athlete" || req.method === "GET" || req.method === "HEAD") {
    next();
    return;
  }

  const exerciseId = Number(req.path.split("/")[1]);

  if (!Number.isInteger(exerciseId) || exerciseId < 1) {
    res.status(400).json({ error: "Invalid exercise id" });
    return;
  }

  const exercise = await findExerciseForUser(exerciseId, user.id);

  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  const workout = await findWorkoutForUser(exercise.workoutId, user.id);

  if (!workout) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  if (!isAthleteEditableProgram(workout, user.id)) {
    res.status(403).json({ error: "Coach programs are read-only" });
    return;
  }

  next();
});

exerciseByIdRouter.get("/:id", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid exercise id" });
    return;
  }

  const exercise = await findExerciseForUser(id, user.id);

  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  const [enriched] = await enrichExercises([exercise]);
  res.json(enriched);
});

exerciseByIdRouter.patch("/:id", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid exercise id" });
    return;
  }

  const exercise = await findExerciseForUser(id, user.id);

  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  const [workout] = await db
    .select({ defaultRestSec: workouts.defaultRestSec })
    .from(workouts)
    .where(eq(workouts.id, exercise.workoutId));

  const parsed = parseExerciseBody(req.body, workout?.defaultRestSec ?? 90);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  if (await hasUnknownCatalogId([parsed.value.catalogId])) {
    res.status(400).json({ error: UNKNOWN_CATALOG_EXERCISE });
    return;
  }

  const updated = await updateExerciseWithSets(exercise, parsed.value);
  const [enriched] = await enrichExercises([updated]);
  res.json(enriched);
});

exerciseByIdRouter.delete("/:id", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid exercise id" });
    return;
  }

  const exercise = await findExerciseForUser(id, user.id);

  if (!exercise) {
    res.status(404).json({ error: "Exercise not found" });
    return;
  }

  await db.transaction((tx) => archiveExercises(tx, [id]));
  res.status(204).send();
});
