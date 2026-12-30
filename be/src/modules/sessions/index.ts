// Public API of the sessions module. Outside src/modules/sessions import only from here.

// Routers
export { sessionsRouter, workoutSessionsRouter } from "./routes/sessions";
export { sessionSetsRouter } from "./routes/sets";

// History (used by the coach client detail)
export { loadSessionHistoryPage } from "./services/sessionHistoryAccess";

// Account deletion step
export { deleteSessionsOfUser } from "./services/sessionAccess";

// Per-session totals (used by analytics)
export {
  computeSessionDurationMin,
  computeSessionVolumeKg,
  groupLoggedSetsBySession,
} from "./services/sessionHistory";
export type { LoggedSetRow, RecentSessionSummary, SessionSetsGroup } from "./services/sessionHistory";
