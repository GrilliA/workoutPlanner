// Public API of the coaching module. Outside src/modules/coaching import only from here.
export { coachingRouter } from "./routes";
export { findCoachAthleteLink, getCoachAthlete, listCoachAthletes } from "./services/coachAthleteAccess";
export { findLinkedCoachId, getAthleteCoach, linkAthleteToCoachByCode, unlinkAthleteFromCoach } from "./services/coachInvite";
export { setUnlinkSteps } from "./services/unlinkSteps";
