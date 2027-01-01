import { Router } from "express";
import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { exercises, programAssignments, workouts } from "../../../db/schema";
import { getCoachAthlete } from "../../coaching";
import {
  templateColumns,
  templateGroupBy,
  saveWorkoutProgram,
  validateWorkoutProgramInput,
  listProgramDaysWithExercises,
} from "../../programs";
import {
  validateAssignmentDates,
  validatePartialAssignmentDates,
} from "../services/assignmentStatus";
import { listCoachAssignments } from "../services/coachDashboard";
import {
  assignBlankProgram,
  assignFromProgramInput,
  assignFromTemplate,
  coachOwnsAthleteProgram,
  revokeAssignment,
  updateAssignmentDates,
} from "../services/programAssignment";
import { getAuthUser } from "../../../types/auth";

/** Coach assignments and the programs assigned to a client. Mounted by coachRouter. */
export const coachAssignmentsRouter = Router();

coachAssignmentsRouter.get("/assignments", async (req, res) => {
  const coach = getAuthUser(req);
  const assignments = await listCoachAssignments(coach.id);
  res.json(assignments);
});

coachAssignmentsRouter.post("/assignments", async (req, res) => {
  const coach = getAuthUser(req);
  const body = req.body as Record<string, unknown>;
  const athleteId = Number(body.athleteId);
  const dates = validateAssignmentDates(body);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "athleteId must be a positive integer" });
    return;
  }

  if (!dates.ok) {
    res.status(400).json({ error: dates.error });
    return;
  }

  const client = await getCoachAthlete(coach.id, athleteId);

  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  const templateId =
    body.templateId === undefined || body.templateId === null
      ? undefined
      : Number(body.templateId);

  if (templateId !== undefined && (!Number.isInteger(templateId) || templateId < 1)) {
    res.status(400).json({ error: "templateId must be a positive integer" });
    return;
  }

  const name =
    typeof body.name === "string" && body.name.trim().length > 0
      ? body.name.trim()
      : undefined;

  const hasProgram =
    body.program !== undefined && body.program !== null;

  if (templateId !== undefined && hasProgram) {
    res.status(400).json({ error: "Cannot combine templateId and program" });
    return;
  }

  let result;

  if (hasProgram) {
    const parsed = validateWorkoutProgramInput(body.program);

    if (!parsed.ok) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    result = await assignFromProgramInput(
      coach.id,
      athleteId,
      dates.value,
      parsed.value,
    );
  } else if (templateId !== undefined) {
    result = await assignFromTemplate(
      coach.id,
      athleteId,
      templateId,
      dates.value,
    );
  } else {
    result = await assignBlankProgram(
      coach.id,
      athleteId,
      dates.value,
      name,
    );
  }

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(201).json({
    assignment: result.assignment,
    workout: result.workout,
  });
});

coachAssignmentsRouter.post("/assignments/:id/revoke", async (req, res) => {
  const coach = getAuthUser(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "Invalid assignment id" });
    return;
  }

  const updated = await revokeAssignment(coach.id, id);

  if (!updated) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  res.json(updated);
});

coachAssignmentsRouter.patch("/assignments/:id", async (req, res) => {
  const coach = getAuthUser(req);
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "Invalid assignment id" });
    return;
  }

  const [existing] = await db
    .select({
      startsAt: programAssignments.startsAt,
      expiresAt: programAssignments.expiresAt,
      coachId: programAssignments.coachId,
    })
    .from(programAssignments)
    .where(eq(programAssignments.id, id));

  if (!existing || existing.coachId !== coach.id) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  const dates = validatePartialAssignmentDates(req.body, {
    startsAt: existing.startsAt,
    expiresAt: existing.expiresAt,
  });

  if (!dates.ok) {
    res.status(400).json({ error: dates.error });
    return;
  }

  const updated = await updateAssignmentDates(coach.id, id, dates.value);

  if (!updated) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }

  if ("ok" in updated && updated.ok === false) {
    res.status(updated.status).json({ error: updated.error });
    return;
  }

  res.json(updated);
});

coachAssignmentsRouter.put("/clients/:athleteId/programs/:workoutId", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);
  const workoutId = Number(req.params.workoutId);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "Invalid athlete id" });
    return;
  }

  if (!Number.isInteger(workoutId) || workoutId < 1) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const client = await getCoachAthlete(coach.id, athleteId);

  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  const owns = await coachOwnsAthleteProgram(coach.id, athleteId, workoutId);

  if (!owns) {
    res.status(404).json({ error: "Program not found" });
    return;
  }

  const parsed = validateWorkoutProgramInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const result = await saveWorkoutProgram(athleteId, parsed.value, workoutId, {
    kind: "program",
    createdByUserId: coach.id,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json(result.workout);
});

coachAssignmentsRouter.get("/clients/:athleteId/programs/:workoutId", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);
  const workoutId = Number(req.params.workoutId);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "Invalid athlete id" });
    return;
  }

  if (!Number.isInteger(workoutId) || workoutId < 1) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const client = await getCoachAthlete(coach.id, athleteId);

  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  const owns = await coachOwnsAthleteProgram(coach.id, athleteId, workoutId);

  if (!owns) {
    res.status(404).json({ error: "Program not found" });
    return;
  }

  const [program] = await db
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
        eq(workouts.id, workoutId),
        eq(workouts.userId, athleteId),
        eq(workouts.kind, "program"),
      ),
    )
    .groupBy(...templateGroupBy);

  if (!program) {
    res.status(404).json({ error: "Program not found" });
    return;
  }

  const days = await listProgramDaysWithExercises(workoutId);
  res.json({ ...program, days });
});
