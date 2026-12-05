import { Router } from "express";
import { getAuthUser } from "../../types/auth";
import { todayInRome } from "../../services/assignmentStatus";
import { listCoachClientRows } from "./services/clientSnapshots";

/** The coach's client list with subscription, activity and risk. Mounted by coachRouter. */
export const clientsRouter = Router();

clientsRouter.get("/clients", async (req, res) => {
  const coach = getAuthUser(req);
  const clients = await listCoachClientRows(coach.id, todayInRome());
  res.json(clients);
});

clientsRouter.post("/clients", (_req, res) => {
  res.status(410).json({
    error:
      "Creating clients is deprecated. Share your invite code so athletes can link their account.",
  });
});
