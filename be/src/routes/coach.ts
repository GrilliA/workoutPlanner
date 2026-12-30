import { Router } from "express";
import { db } from "../db";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { coachBusinessRouter } from "../modules/business";
import { coachSubscriptionsRouter } from "../modules/subscriptions";
import { coachTodayRouter } from "../modules/today";
import {
  coachAssignmentsRouter,
  getCoachDashboardStats,
  listAthleteAssignmentsForCoach,
  listCoachRecentActivity,
} from "../modules/assignments";
import { coachingRouter, getCoachAthlete, lockCoachAthleteLink } from "../modules/coaching";
import { clientsRouter, validateResetPasswordInput } from "../modules/clients";
import { coachTemplatesRouter } from "../modules/programs";
import { coachAnalyticsRouter } from "../modules/analytics";
import { loadSessionHistoryPage } from "../modules/sessions";
import { hashPassword, replacePassword } from "../modules/auth";
import { getAuthUser } from "../types/auth";

export const coachRouter = Router();

coachRouter.use(requireAuth, requireRole("coach"));
coachRouter.use(coachSubscriptionsRouter);
coachRouter.use(coachTodayRouter);
coachRouter.use(coachBusinessRouter);
coachRouter.use(coachTemplatesRouter);
coachRouter.use(coachingRouter);
coachRouter.use(clientsRouter);
coachRouter.use(coachAssignmentsRouter);
coachRouter.use(coachAnalyticsRouter);


coachRouter.get("/dashboard", async (req, res) => {
  const coach = getAuthUser(req);
  const [stats, recentActivity] = await Promise.all([
    getCoachDashboardStats(coach.id),
    listCoachRecentActivity(coach.id),
  ]);
  res.json({ ...stats, recentActivity });
});

coachRouter.get("/clients/:athleteId", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "Invalid athlete id" });
    return;
  }

  const client = await getCoachAthlete(coach.id, athleteId);

  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  const [assignments, recentSessions] = await Promise.all([
    listAthleteAssignmentsForCoach(coach.id, athleteId),
    loadSessionHistoryPage(athleteId, 1, 20),
  ]);

  res.json({
    client,
    assignments,
    recentSessions: recentSessions.items,
  });
});

coachRouter.post("/clients/:athleteId/reset-password", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "Invalid athlete id" });
    return;
  }

  const client = await getCoachAthlete(coach.id, athleteId);

  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  const parsed = validateResetPasswordInput(req.body);

  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  const passwordHash = await hashPassword(parsed.value.password);

  const isReset = await db.transaction(async (tx) => {
    // Unlinked, or the athlete's account deleted, while the password was being hashed.
    if (!(await lockCoachAthleteLink(tx, coach.id, athleteId))) {
      return false;
    }

    await replacePassword(tx, athleteId, passwordHash);
    return true;
  });

  if (!isReset) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  res.json({ ok: true });
});
