// Public API of the coaching module. Outside src/modules/coaching import only from here.
export { coachingRouter } from "./routes";
export { COACHING_ERRORS } from "./errors";
export { findCoachAthleteLink, getCoachAthlete, listCoachAthletes } from "./services/coachAthleteAccess";
export { getAthleteCoach, linkAthleteToCoachByCode, unlinkAthleteFromCoach } from "./services/coachInvite";
export { setUnlinkSteps } from "./services/unlinkSteps";
