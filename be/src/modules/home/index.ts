// Public API of the home module. Outside src/modules/home import only from here.
export { athleteHomeRouter } from "./routes";

// Coaching status of the athlete (used by GET /athlete/coach in routes/athlete.ts)
export { loadAthleteCoaching } from "./services/athleteHome";
