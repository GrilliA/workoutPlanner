import { Router } from "express";
import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { exercises, workouts } from "../../../db/schema";
import { getAuthUser } from "../../../types/auth";
import { listProgramDaysWithExercises } from "../services/workoutDayAccess";
import {
  saveWorkoutProgram,
  validateWorkoutProgramInput,
} from "../services/workoutProgram";

/** Coach templates: /coach/templates. Mounted by coachRouter after requireRole("coach"). */
export const coachTemplatesRouter = Router();

export const templateColumns = {
  id: workouts.id,
  name: workouts.name,
  defaultRestSec: workouts.defaultRestSec,
  workoutType: workouts.workoutType,
  frequency: workouts.frequency,
  isActive: workouts.isActive,
  kind: workouts.kind,
  createdAt: workouts.createdAt,
};

export const templateGroupBy = [
  workouts.id,
  workouts.name,
  workouts.defaultRestSec,
  workouts.workoutType,
  workouts.frequency,
  workouts.isActive,
  workouts.kind,
  workouts.createdAt,
] as const;

coachTemplatesRouter.get("/templates", async (req, res) => {
  const coach = getAuthUser(req);

  const templates = await db
    .select({
      ...templateColumns,
      exerciseCount: count(exercises.id),
    })
    .from(workouts)
    .leftJoin(
      exercises,
      and(eq(workouts.id, exercises.workoutId), isNull(exercises.archivedAt)),
    )
    .where(and(eq(workouts.userId, coach.id), eq(workouts.kind, "template")))
    .groupBy(...templateGroupBy);

  res.json(templates);
});

coachTemplatesRouter.post("/templates/program", async (req, res) => {
  const coach = getAuthUser(req);
  const parsed = validateWorkoutProgramInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const result = await saveWorkoutProgram(coach.id, parsed.value, undefined, {
    kind: "template",
    createdByUserId: coach.id,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(201).json(result.workout);
});

coachTemplatesRouter.put("/templates/:id/program", async (req, res) => {
  const coach = getAuthUser(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "Invalid template id" });
    return;
  }

  const [existing] = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(
      and(
        eq(workouts.id, id),
        eq(workouts.userId, coach.id),
        eq(workouts.kind, "template"),
      ),
    );

  if (!existing) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  const parsed = validateWorkoutProgramInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const result = await saveWorkoutProgram(coach.id, parsed.value, id, {
    kind: "template",
    createdByUserId: coach.id,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json(result.workout);
});

coachTemplatesRouter.get("/templates/:id", async (req, res) => {
  const coach = getAuthUser(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "Invalid template id" });
    return;
  }

  const [template] = await db
    .select({
      ...templateColumns,
      exerciseCount: count(exercises.id),
    })
    .from(workouts)
    .leftJoin(
      exercises,
      and(eq(workouts.id, exercises.workoutId), isNull(exercises.archivedAt)),
    )
    .where(
      and(
        eq(workouts.id, id),
        eq(workouts.userId, coach.id),
        eq(workouts.kind, "template"),
      ),
    )
    .groupBy(...templateGroupBy);

  if (!template) {
    res.status(404).json({ error: "Template not found" });
    return;
  }

  const days = await listProgramDaysWithExercises(id);
  res.json({ ...template, days });
});
