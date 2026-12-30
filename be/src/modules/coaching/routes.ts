import { Router } from "express";
import { getAuthUser } from "../../types/auth";
import { COACHING_ERRORS } from "./errors";
import { unlinkCoachAthlete } from "./services/coachAthleteAccess";
import { getOrCreateCoachInviteCode, rotateCoachInviteCode } from "./services/coachInvite";

/** Coach side of the coach–athlete link: invite code, unlink. Mounted by coachRouter. */
export const coachingRouter = Router();

coachingRouter.get("/invite-code", async (req, res) => {
  const coach = getAuthUser(req);
  const invite = await getOrCreateCoachInviteCode(coach.id);
  res.json({ code: invite.code, updatedAt: invite.updatedAt });
});

coachingRouter.post("/invite-code/rotate", async (req, res) => {
  const coach = getAuthUser(req);
  const invite = await rotateCoachInviteCode(coach.id);
  res.json({ code: invite.code, updatedAt: invite.updatedAt });
});

coachingRouter.delete("/clients/:athleteId", async (req, res) => {
  const coach = getAuthUser(req);
  const athleteId = Number(req.params.athleteId);

  if (!Number.isInteger(athleteId) || athleteId < 1) {
    res.status(400).json(COACHING_ERRORS.invalidAthleteId);
    return;
  }

  const unlinked = await unlinkCoachAthlete(coach.id, athleteId);

  if (!unlinked) {
    res.status(404).json(COACHING_ERRORS.clientNotFound);
    return;
  }

  res.json({ ok: true });
});
