import { Router } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db";
import { refreshTokens, users } from "../db/schema";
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
import { coachingRouter, getCoachAthlete } from "../modules/coaching";
import { clientsRouter, validateResetPasswordInput } from "../modules/clients";
import { coachTemplatesRouter } from "../modules/programs";
import { loadSessionHistoryPage } from "../services/sessionHistoryAccess";
import { hashPassword } from "../services/password";
import { getAuthUser } from "../types/auth";
import {
  loadCoachAnalyticsOverview,
  loadCoachAthleteAnalytics,
  parseStatsRange,
} from "../services/coachAnalytics";

export const coachRouter = Router();

coachRouter.use(requireAuth, requireRole("coach"));
coachRouter.use(coachSubscriptionsRouter);
coachRouter.use(coachTodayRouter);
coachRouter.use(coachBusinessRouter);
coachRouter.use(coachTemplatesRouter);
coachRouter.use(coachingRouter);
coachRouter.use(clientsRouter);
coachRouter.use(coachAssignmentsRouter);


coachRouter.get("/dashboard", async (req, res) => {
  const coach = getAuthUser(req);
  const [stats, recentActivity] = await Promise.all([
    getCoachDashboardStats(coach.id),
    listCoachRecentActivity(coach.id),
  ]);
  res.json({ ...stats, recentActivity });
});

coachRouter.get("/analytics/overview", async (req, res) => {
  const coach = getAuthUser(req);
  const range = parseStatsRange(req.query.range) ?? "4w";
  const overview = await loadCoachAnalyticsOverview(coach.id, range);
  res.json(overview);
});

coachRouter.get("/analytics/clients/:athleteId", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);
  const range = parseStatsRange(req.query.range) ?? "4w";

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json({ error: "Invalid athlete id" });
    return;
  }

  const detail = await loadCoachAthleteAnalytics(coach.id, athleteId, range);

  if (!detail) {
    res.status(404).json({ error: "Client not found" });
    return;
  }

  res.json(detail);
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

  await db.transaction(async (tx) => {
    const now = new Date();

    await tx
      .update(users)
      .set({ passwordHash, updatedAt: now })
      .where(eq(users.id, athleteId));

    await tx
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(
        and(eq(refreshTokens.userId, athleteId), isNull(refreshTokens.revokedAt)),
      );
  });

  res.json({ ok: true });
});







