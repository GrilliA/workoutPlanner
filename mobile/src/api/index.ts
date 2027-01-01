export { API_BASE } from "./config";
export { ApiError, apiRequest, refreshAccessToken } from "./client";
export { clearApiCache } from "./responseCache";
export * from "./schemas";
export {
  getWorkouts,
  getWorkout,
  createWorkout,
  updateWorkout,
  saveWorkoutProgram,
} from "./workouts";
export {
  getExercisesByWorkout,
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
} from "./exercises";
export { searchCatalogExercises, getCatalogExercise, getCatalogFacets } from "./catalog";
export {
  hydrateExercisesFromCatalog,
  deriveImageUrlEnd,
  catalogImageUrlsFromId,
} from "./hydrateCatalog";
export {
  login,
  register,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount,
  requestPasswordReset,
  logout,
} from "./auth";
export {
  startSession,
  getSessionsByWorkout,
  getSessions,
  getSession,
  getSessionExercises,
  getSessionHistory,
  patchSession,
  abandonSession,
} from "./sessions";
export { getStats, getAthleteAnalytics } from "./stats";
export {
  getActiveAssignment,
  revokeActiveAssignment,
  markAssignmentSeen,
} from "./assignments";
export type { ActiveAssignment } from "./schemas/assignment";
export {
  getAthleteCoach,
  getAthleteHome,
  linkAthleteCoach,
  unlinkAthleteCoach,
} from "./athlete";
export type { AthleteCoach } from "./athlete";
export {
  getWorkoutDays,
  getWorkoutDay,
  createWorkoutDay,
  updateWorkoutDay,
  deleteWorkoutDay,
  setWorkoutDayWeekdays,
  getWorkoutDayExercises,
  createWorkoutDayExercise,
  getWorkoutScheduleToday,
  getWorkoutScheduleWeek,
  setScheduleOverride,
  deleteScheduleOverride,
} from "./workoutdays";
