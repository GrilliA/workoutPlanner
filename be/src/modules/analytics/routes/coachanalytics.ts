import { Router } from "express";
import { getAuthUser } from "../../../types/auth";
import {
  loadCoachAnalyticsOverview,
  loadCoachAthleteAnalytics,
  parseStatsRange,
} from "../services/coachAnalytics";

// Mounted by coachRouter, which checks auth and the coach role.
export const coachAnalyticsRouter = Router();

coachAnalyticsRouter.get("/analytics/overview", async (req, res) => {
  const coach = getAuthUser(req);
  const range = parseStatsRange(req.query.range) ?? "4w";
  const overview = await loadCoachAnalyticsOverview(coach.id, range);
  res.json(overview);
});

coachAnalyticsRouter.get("/analytics/clients/:athleteId", async (req, res) => {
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
