import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { isUniqueViolation } from "../../../db/errors";
import { loggedSets, workoutSessions, workouts } from "../../../db/schema";
import { requireAuth } from "../../../middleware/requireAuth";
import { sessionStartRateLimit } from "../../../middleware/sessionStartRateLimit";
import {
  enrichExercises,
  findWorkoutDayForUser,
  validateStartSessionInput,
  findWorkoutForUser,
  isCoachAuthoredProgram,
} from "../../programs";
import { getActiveAssignmentForAthlete } from "../../assignments";
import { resolveWorkoutDayForDate } from "../../schedule";
import {
  findActiveSessionForUser,
  findExerciseInWorkout,
  findSessionForUser,
  insertSessionOfActiveDay,
  listExercisesOfSession,
} from "../services/sessionAccess";
import {
  clampToSessionWindow,
  keepInsideSession,
  validatePatchSessionInput,
} from "../services/sessionValidation";
import { getAuthUser } from "../../../types/auth";
import { sessionHistoryRouter } from "./history";

function parseWorkoutId(params: Record<string, string | undefined>): number {
  return Number(params.workoutId);
}

const sessionColumns = {
  id: workoutSessions.id,
  workoutId: workoutSessions.workoutId,
  workoutDayId: workoutSessions.workoutDayId,
  userId: workoutSessions.userId,
  status: workoutSessions.status,
  startedAt: workoutSessions.startedAt,
  completedAt: workoutSessions.completedAt,
  notes: workoutSessions.notes,
};

const loggedSetColumns = {
  id: loggedSets.id,
  sessionId: loggedSets.sessionId,
  exerciseId: loggedSets.exerciseId,
  setNumber: loggedSets.setNumber,
  weightKg: loggedSets.weightKg,
  reps: loggedSets.reps,
  rir: loggedSets.rir,
  tutSec: loggedSets.tutSec,
  loggedAt: loggedSets.loggedAt,
};

async function loadSessionWithSets(sessionId: number, userId: number) {
  const session = await findSessionForUser(sessionId, userId);

  if (!session) {
    return null;
  }

  const sets = await db
    .select(loggedSetColumns)
    .from(loggedSets)
    .where(eq(loggedSets.sessionId, sessionId))
    .orderBy(loggedSets.exerciseId, loggedSets.setNumber);

  return { ...session, sets };
}

export const workoutSessionsRouter = Router({ mergeParams: true });

// Its own registration: passed with the handler, it would widen the handler's req.params type.
workoutSessionsRouter.post("/", sessionStartRateLimit);

workoutSessionsRouter.post("/", async (req, res) => {
  const user = getAuthUser(req);
  const workoutId = parseWorkoutId(req.params);
  const parsed = validateStartSessionInput(req.body);

  if (Number.isNaN(workoutId)) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const workout = await findWorkoutForUser(workoutId, user.id);

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  if (!workout.isActive) {
    res.status(409).json({ error: "Workout is inactive" });
    return;
  }

  if (user.role === "athlete") {
    const assignment = await getActiveAssignmentForAthlete(user.id);

    if (assignment && assignment.workoutId !== workoutId) {
      res.status(403).json({
        error:
          "A coach program is in progress. Cancel the assignment to train on another program.",
      });
      return;
    }

    if (!assignment && isCoachAuthoredProgram(workout)) {
      res.status(403).json({ error: "No active program assignment for this workout" });
      return;
    }
  }

  const activeSession = await findActiveSessionForUser(user.id);

  if (activeSession) {
    res.status(409).json({ error: "An in-progress session already exists" });
    return;
  }

  let workoutDayId = parsed.value.workoutDayId;

  if (workoutDayId !== undefined) {
    const day = await findWorkoutDayForUser(workoutDayId, user.id);

    if (!day || day.workoutId !== workoutId) {
      res.status(400).json({ error: "workoutDayId does not belong to this workout" });
      return;
    }
  } else {
    const resolved = await resolveWorkoutDayForDate(workoutId, user.id);

    if (!resolved) {
      res.status(409).json({ error: "No workout scheduled for today" });
      return;
    }

    workoutDayId = resolved.workoutDayId;
  }

  try {
    const created = await insertSessionOfActiveDay({ workoutId, workoutDayId, userId: user.id });

    if (!created) {
      res.status(400).json({ error: "workoutDayId does not belong to this workout" });
      return;
    }

    res.status(201).json({ ...created, sets: [] });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "An in-progress session already exists" });
      return;
    }

    throw error;
  }
});

workoutSessionsRouter.get("/", async (req, res) => {
  const user = getAuthUser(req);
  const workoutId = parseWorkoutId(req.params);

  if (Number.isNaN(workoutId)) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const workout = await findWorkoutForUser(workoutId, user.id);

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  const sessions = await db
    .select(sessionColumns)
    .from(workoutSessions)
    .where(and(eq(workoutSessions.workoutId, workoutId), eq(workoutSessions.userId, user.id)))
    .orderBy(desc(workoutSessions.startedAt));

  res.json(sessions);
});

export const sessionsRouter = Router();

sessionsRouter.use(requireAuth);
// Before "/:id", which would take "history" as an id.
sessionsRouter.use(sessionHistoryRouter);

sessionsRouter.get("/", async (req, res) => {
  const user = getAuthUser(req);

  const sessions = await db
    .select({
      ...sessionColumns,
      workoutName: workouts.name,
    })
    .from(workoutSessions)
    .innerJoin(workouts, eq(workoutSessions.workoutId, workouts.id))
    .where(eq(workoutSessions.userId, user.id))
    .orderBy(desc(workoutSessions.startedAt));

  res.json(sessions);
});

sessionsRouter.get("/:id", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  const session = await loadSessionWithSets(id, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.json(session);
});

sessionsRouter.get("/:id/exercises", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  const session = await findSessionForUser(id, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  res.json(await enrichExercises(await listExercisesOfSession(session)));
});

sessionsRouter.patch("/:id", async (req, res) => {
  const user = getAuthUser(req);
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  const parsed = validatePatchSessionInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const session = await loadSessionWithSets(id, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  // A close resent after a lost response finds the session already closed
  // the same way: answer with what was saved instead of failing.
  if (session.status === parsed.value.status) {
    res.json(session);
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  const completedAt = clampToSessionWindow(
    "completedAt",
    req.body.completedAt,
    session.startedAt,
    new Date(),
  );

  if (!completedAt.ok) {
    res.status(400).json({ error: completedAt.error });
    return;
  }

  const flushSets = parsed.value.sets;

  if (flushSets !== undefined) {
    for (const set of flushSets) {
      const exercise = await findExerciseInWorkout(
        set.exerciseId,
        session.workoutId,
        session.workoutDayId,
      );

      if (!exercise) {
        res.status(400).json({ error: "Exercise does not belong to this workout" });
        return;
      }
    }

    // Sets logged offline keep the time on the phone, held inside the session.
    const setsToStore = flushSets.map((set) => ({
      sessionId: id,
      exerciseId: set.exerciseId,
      setNumber: set.setNumber,
      weightKg: set.weightKg,
      reps: set.reps,
      rir: set.rir,
      tutSec: set.tutSec,
      loggedAt: keepInsideSession(
        set.loggedAt ?? completedAt.value,
        session.startedAt,
        completedAt.value,
      ),
    }));

    try {
      const result = await db.transaction(async (tx) => {
        // Same lock as the set writes: one in flight finishes first, a later one sees the close.
        await tx
          .select({ id: workoutSessions.id })
          .from(workoutSessions)
          .where(eq(workoutSessions.id, id))
          .for("update");

        await tx.delete(loggedSets).where(eq(loggedSets.sessionId, id));

        if (setsToStore.length > 0) {
          await tx.insert(loggedSets).values(setsToStore);
        }

        const [updated] = await tx
          .update(workoutSessions)
          .set({
            status: parsed.value.status,
            completedAt: completedAt.value,
          })
          .where(eq(workoutSessions.id, id))
          .returning();

        const sets = await tx
          .select(loggedSetColumns)
          .from(loggedSets)
          .where(eq(loggedSets.sessionId, id))
          .orderBy(loggedSets.exerciseId, loggedSets.setNumber);

        return { ...updated, sets };
      });

      res.json(result);
      return;
    } catch (error) {
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: "Set already logged for this exercise and set number" });
        return;
      }

      throw error;
    }
  }

  const result = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(workoutSessions)
      .set({
        status: parsed.value.status,
        completedAt: completedAt.value,
      })
      .where(eq(workoutSessions.id, id))
      .returning();

    const sets = await tx
      .select(loggedSetColumns)
      .from(loggedSets)
      .where(eq(loggedSets.sessionId, id))
      .orderBy(loggedSets.exerciseId, loggedSets.setNumber);

    return { ...updated, sets };
  });

  res.json(result);
});
