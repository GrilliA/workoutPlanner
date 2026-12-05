import { Router } from "express";
import {
  loadSessionHistoryPage,
  parseSessionHistoryLimit,
  parseSessionHistoryPage,
} from "../services/sessionHistoryAccess";
import { getAuthUser } from "../../../types/auth";

// Mounted by sessionsRouter, after requireAuth.
export const sessionHistoryRouter = Router();

sessionHistoryRouter.get("/history", async (req, res) => {
  const user = getAuthUser(req);
  const page = parseSessionHistoryPage(req.query.page);
  const limit = parseSessionHistoryLimit(req.query.limit);
  const history = await loadSessionHistoryPage(user.id, page, limit);

  res.json(history);
});
