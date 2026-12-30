// Public API of the schedule module. Outside src/modules/schedule import only from here.

// Router (mounted on /workouts/:workoutId/schedule in routes/index.ts)
export { workoutScheduleRouter } from "./routes";

// Program day for a date or a week (used by sessions and athlete home)
export { resolveWorkoutDayForDate, resolveWorkoutDaysForWeek } from "./services/scheduleAccess";

// Account deletion step
export { deleteScheduleOverridesOfUser } from "./services/scheduleAccess";

export type { ResolvedWorkoutDay } from "./services/workoutSchedule";
