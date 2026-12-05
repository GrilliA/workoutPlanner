import { Router } from "express";
import { athleteRouter } from "./athlete";
import { authRouter } from "./auth";
import { catalogRouter } from "../modules/catalog";
import { coachRouter } from "./coach";
import { exerciseByIdRouter, workoutsRouter } from "../modules/programs";
import { sessionsRouter, sessionSetsRouter } from "./sessions";
import { statsRouter } from "./stats";
import { assignmentsRouter } from "./assignments";
import { setUnlinkSteps } from "../modules/coaching";
import { endOpenSubscription } from "../modules/subscriptions";
import { revokeCoachAssignments } from "../services/programAssignment";

// Unlinking a coach and an athlete also ends the open subscription (kept for the business
// numbers) and revokes the coach's assignments, in this order, in the unlink transaction.
setUnlinkSteps([endOpenSubscription, revokeCoachAssignments]);

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/athlete", athleteRouter);
apiRouter.use("/coach", coachRouter);
apiRouter.use("/assignments", assignmentsRouter);
apiRouter.use("/catalog", catalogRouter);
apiRouter.use("/workouts", workoutsRouter);
apiRouter.use("/exercises", exerciseByIdRouter);
apiRouter.use("/sessions", sessionsRouter);
apiRouter.use("/sessions/:sessionId/sets", sessionSetsRouter);
apiRouter.use("/stats", statsRouter);
