import { Router } from "express";
import { getAuthUser } from "../../types/auth";
import { loadAthleteHome } from "./services/athleteHome";

// Mounted by athleteRouter, which checks auth and the athlete role.
export const athleteHomeRouter = Router();

athleteHomeRouter.get("/home", async (req, res) => {
  const athlete = getAuthUser(req);
  res.json(await loadAthleteHome(athlete.id));
});
