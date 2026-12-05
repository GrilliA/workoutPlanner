// Public API of the programs module. Outside src/modules/programs import only from here.

// Routers
export { workoutsRouter } from "./routes/workouts";
export { exerciseByIdRouter } from "./routes/exercises";
export { coachTemplatesRouter, templateColumns, templateGroupBy } from "./routes/coachtemplates";

// Programs (used by assignments and the coach client-program routes)
export { saveWorkoutProgram, validateWorkoutProgramInput } from "./services/workoutProgram";
export type { WorkoutProgramInput } from "./services/workoutProgram";
export { findWorkoutForUser } from "./services/workoutAccess";
export { isCoachAuthoredProgram } from "./services/programOwnership";

// Program days (used by sessions, schedule and athlete home)
export {
  deleteScheduleOverride,
  ensureDefaultWorkoutDay,
  findWorkoutDayForUser,
  listEnrichedWorkoutDays,
  listProgramDaysWithExercises,
  resolveWorkoutDayForDate,
  resolveWorkoutDaysForWeek,
  upsertScheduleOverride,
} from "./services/workoutDayAccess";
export { validateScheduleOverrideInput, validateStartSessionInput } from "./services/workoutDayValidation";

// Set cap (also the highest setNumber a session can log)
export { MAX_SETS_PER_EXERCISE } from "./services/exerciseSetValidation";

// One-off data scripts
export { replaceSetPrescriptionsForExercise } from "./services/exerciseSetAccess";
