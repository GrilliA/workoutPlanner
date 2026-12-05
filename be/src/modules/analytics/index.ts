// Public API of the analytics module. Outside src/modules/analytics import only from here.

// Routers
export { statsRouter } from "./routes/stats";
export { coachAnalyticsRouter } from "./routes/coachanalytics";

// Estimated one-rep max (used by today for personal records)
export { computeE1RM } from "./services/analytics";

// Rolling week (used by the athlete home)
export { isWithinRollingWindow, ROLLING_WINDOW_DAYS } from "./services/stats";
