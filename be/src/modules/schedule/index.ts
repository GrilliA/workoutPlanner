// Public API of the schedule module. Outside src/modules/schedule import only from here.
export { workoutScheduleRouter } from "./routes";

// Program day for a date (used by sessions and athlete home)
export { resolveWorkoutDayForDate, resolveWorkoutDaysForWeek } from "./services/workoutScheduleAccess";
export type { ResolvedWorkoutDay } from "./services/workoutSchedule";
