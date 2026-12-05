import { Router, type RequestHandler } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { getAuthUser } from "../types/auth";
import { athleteRouter } from "./athlete";
import { authRouter } from "../modules/auth";
import { catalogRouter } from "../modules/catalog";
import { coachRouter } from "./coach";
import { exerciseByIdRouter, findWorkoutForUser, workoutsRouter } from "../modules/programs";
import { sessionsRouter, sessionSetsRouter, workoutSessionsRouter } from "../modules/sessions";
import { statsRouter } from "../modules/analytics";
import { workoutScheduleRouter } from "../modules/schedule";
import { assignmentsRouter, revokeCoachAssignments } from "../modules/assignments";
import { setUnlinkSteps } from "../modules/coaching";
import { endOpenSubscription } from "../modules/subscriptions";

// Unlinking a coach and an athlete also ends the open subscription (kept for the business
// numbers) and revokes the coach's assignments, in this order, in the unlink transaction.
setUnlinkSteps([endOpenSubscription, revokeCoachAssignments]);

/** The program must exist and belong to the user (or be assigned to them). */
const requireOwnWorkout: RequestHandler = async (req, res, next) => {
  const user = getAuthUser(req);
  const workoutId = Number(req.params.workoutId);

  if (Number.isNaN(workoutId)) {
    res.status(400).json({ error: "Invalid workout id" });
    return;
  }

  const workout = await findWorkoutForUser(workoutId, user.id);

  if (!workout) {
    res.status(404).json({ error: "Workout not found" });
    return;
  }

  next();
};

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/athlete", athleteRouter);
apiRouter.use("/coach", coachRouter);
apiRouter.use("/assignments", assignmentsRouter);
apiRouter.use("/catalog", catalogRouter);
apiRouter.use("/workouts/:workoutId/sessions", requireAuth, requireOwnWorkout, workoutSessionsRouter);
apiRouter.use("/workouts", workoutsRouter);
// After workoutsRouter: its athlete check keeps coach programs read-only, overrides included.
apiRouter.use("/workouts/:workoutId/schedule", requireAuth, requireOwnWorkout, workoutScheduleRouter);
apiRouter.use("/exercises", exerciseByIdRouter);
apiRouter.use("/sessions", sessionsRouter);
apiRouter.use("/sessions/:sessionId/sets", sessionSetsRouter);
apiRouter.use("/stats", statsRouter);
