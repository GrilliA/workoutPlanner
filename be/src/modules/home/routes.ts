import { Router } from "express";
import { getAuthUser } from "../../types/auth";
import { loadAthleteHome } from "./services/athleteHome";

// Mounted by athleteRouter on /athlete/home, behind its athlete role check.
export const athleteHomeRouter = Router();

athleteHomeRouter.get("/", async (req, res) => {
  const athlete = getAuthUser(req);
  res.json(await loadAthleteHome(athlete.id));
});
