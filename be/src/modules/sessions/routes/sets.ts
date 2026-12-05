import { Router } from "express";
import { and, count, eq, ne, or } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { isUniqueViolation } from "../../../db/errors";
import { loggedSets, workoutSessions } from "../../../db/schema";
import { requireAuth } from "../../../middleware/requireAuth";
import {
  findExerciseInWorkout,
  findLoggedSetForSession,
  findSessionForUser,
} from "../services/sessionAccess";
import {
  clampToSessionWindow,
  MAX_SETS_PER_SESSION,
  validateLogSetInput,
  validatePatchLoggedSetInput,
} from "../services/sessionValidation";
import { getAuthUser } from "../../../types/auth";

function parseSessionId(params: Record<string, string | undefined>): number {
  return Number(params.sessionId);
}

// Locks the session: a close or another set write waits, so status and count stay true.
async function isSessionInProgressUnderLock(tx: Tx, sessionId: number) {
  const [locked] = await tx
    .select({ status: workoutSessions.status })
    .from(workoutSessions)
    .where(eq(workoutSessions.id, sessionId))
    .for("update");

  return locked?.status === "in_progress";
}

export const sessionSetsRouter = Router({ mergeParams: true });

sessionSetsRouter.use(requireAuth);

sessionSetsRouter.post("/", async (req, res) => {
  const user = getAuthUser(req);
  const sessionId = parseSessionId(req.params);

  if (Number.isNaN(sessionId)) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  const parsed = validateLogSetInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const session = await findSessionForUser(sessionId, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  const exercise = await findExerciseInWorkout(
    parsed.value.exerciseId,
    session.workoutId,
    session.workoutDayId,
  );

  if (!exercise) {
    res.status(400).json({ error: "Exercise does not belong to this workout" });
    return;
  }

  try {
    const saved = await db.transaction(async (tx) => {
      const isInProgress = await isSessionInProgressUnderLock(tx, sessionId);

      if (!isInProgress) {
        return { ok: false as const, error: "Session is not in progress" };
      }

      const [{ loggedCount }] = await tx
        .select({ loggedCount: count() })
        .from(loggedSets)
        .where(eq(loggedSets.sessionId, sessionId));

      if (loggedCount >= MAX_SETS_PER_SESSION) {
        return { ok: false as const, error: `Session already has ${MAX_SETS_PER_SESSION} sets` };
      }

      const [created] = await tx
        .insert(loggedSets)
        .values({
          sessionId,
          exerciseId: parsed.value.exerciseId,
          setNumber: parsed.value.setNumber,
          weightKg: parsed.value.weightKg,
          reps: parsed.value.reps,
          rir: parsed.value.rir,
          tutSec: parsed.value.tutSec,
        })
        .returning();

      return { ok: true as const, created };
    });

    if (!saved.ok) {
      res.status(409).json({ error: saved.error });
      return;
    }

    res.status(201).json(saved.created);
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({
        error: "Set already logged for this exercise and set number",
      });
      return;
    }
    throw error;
  }
});

sessionSetsRouter.patch("/:setId", async (req, res) => {
  const user = getAuthUser(req);
  const sessionId = parseSessionId(req.params);
  const setId = Number(req.params.setId);

  if (Number.isNaN(sessionId) || Number.isNaN(setId)) {
    res.status(400).json({ error: "Invalid session or set id" });
    return;
  }

  const parsed = validatePatchLoggedSetInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const session = await findSessionForUser(sessionId, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  const existing = await findLoggedSetForSession(setId, sessionId);

  if (!existing) {
    res.status(404).json({ error: "Set not found" });
    return;
  }

  const [updated] = await db
    .update(loggedSets)
    .set(parsed.value)
    .where(eq(loggedSets.id, setId))
    .returning();

  res.json(updated);
});

sessionSetsRouter.delete("/:setId", async (req, res) => {
  const user = getAuthUser(req);
  const sessionId = parseSessionId(req.params);
  const setId = Number(req.params.setId);

  if (Number.isNaN(sessionId) || Number.isNaN(setId)) {
    res.status(400).json({ error: "Invalid session or set id" });
    return;
  }

  const session = await findSessionForUser(sessionId, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  const existing = await findLoggedSetForSession(setId, sessionId);

  if (!existing) {
    res.status(404).json({ error: "Set not found" });
    return;
  }

  await db.delete(loggedSets).where(eq(loggedSets.id, setId));

  res.status(204).send();
});

/**
 * Offline sync: a set is addressed by exercise + set number, so the phone can
 * resend the same write after a lost response without creating a duplicate.
 */
sessionSetsRouter.put("/:exerciseId/:setNumber", async (req, res) => {
  const user = getAuthUser(req);
  const sessionId = parseSessionId(req.params);

  if (Number.isNaN(sessionId)) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const parsed = validateLogSetInput({
    ...req.body,
    exerciseId: req.params.exerciseId,
    setNumber: req.params.setNumber,
  });

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const session = await findSessionForUser(sessionId, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  const exercise = await findExerciseInWorkout(
    parsed.value.exerciseId,
    session.workoutId,
    session.workoutDayId,
  );

  if (!exercise) {
    res.status(400).json({ error: "Exercise does not belong to this workout" });
    return;
  }

  const loggedAt = clampToSessionWindow("loggedAt", req.body.loggedAt, session.startedAt, new Date());

  if (!loggedAt.ok) {
    res.status(400).json({ error: loggedAt.error });
    return;
  }

  const { exerciseId, setNumber, ...values } = parsed.value;

  const saved = await db.transaction(async (tx) => {
    const isInProgress = await isSessionInProgressUnderLock(tx, sessionId);

    if (!isInProgress) {
      return { ok: false as const, error: "Session is not in progress" };
    }

    // A set already at this position is replaced, so it does not count against the cap.
    const [{ otherCount }] = await tx
      .select({ otherCount: count() })
      .from(loggedSets)
      .where(
        and(
          eq(loggedSets.sessionId, sessionId),
          or(ne(loggedSets.exerciseId, exerciseId), ne(loggedSets.setNumber, setNumber)),
        ),
      );

    if (otherCount >= MAX_SETS_PER_SESSION) {
      return { ok: false as const, error: `Session already has ${MAX_SETS_PER_SESSION} sets` };
    }

    const [stored] = await tx
      .insert(loggedSets)
      .values({ sessionId, exerciseId, setNumber, ...values, loggedAt: loggedAt.value })
      .onConflictDoUpdate({
        target: [loggedSets.sessionId, loggedSets.exerciseId, loggedSets.setNumber],
        set: { ...values, loggedAt: loggedAt.value },
      })
      .returning();

    return { ok: true as const, stored };
  });

  if (!saved.ok) {
    res.status(409).json({ error: saved.error });
    return;
  }

  res.json(saved.stored);
});

sessionSetsRouter.delete("/:exerciseId/:setNumber", async (req, res) => {
  const user = getAuthUser(req);
  const sessionId = parseSessionId(req.params);
  const exerciseId = Number(req.params.exerciseId);
  const setNumber = Number(req.params.setNumber);

  if (
    Number.isNaN(sessionId) ||
    !Number.isInteger(exerciseId) ||
    !Number.isInteger(setNumber)
  ) {
    res.status(400).json({ error: "Invalid session, exercise or set number" });
    return;
  }

  const session = await findSessionForUser(sessionId, user.id);

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  if (session.status !== "in_progress") {
    res.status(409).json({ error: "Session is not in progress" });
    return;
  }

  // Already gone is fine: a retried delete must not fail.
  await db
    .delete(loggedSets)
    .where(
      and(
        eq(loggedSets.sessionId, sessionId),
        eq(loggedSets.exerciseId, exerciseId),
        eq(loggedSets.setNumber, setNumber),
      ),
    );

  res.status(204).send();
});
