// Public API of the sessions module. Outside src/features/sessions import only from here.

// Live session screen
export { ExerciseCard } from "./ExerciseCard";
export { FinishWorkoutSheet } from "./FinishWorkoutSheet";
export { ExercisePager } from "./ExercisePager";
export { RestTimerCard } from "./RestTimerCard";
export { SessionActionBar } from "./SessionActionBar";
export { SessionFocusHeader, type ExerciseSegment } from "./SessionFocusHeader";
export { useRestTimer } from "./useRestTimer";
export { groupSetsByExercise } from "./groupSetsByExercise";
export { loadPreviousSetsByExercise } from "./loadPreviousSets";
export {
  formatWeightKg,
  getRestSecForSet,
  getTargetRepsForSet,
  getTargetRirForSet,
  getTargetSetCount,
  isExerciseComplete,
  isValidRir,
  parseWeightInput,
  resolveLogDefaults,
} from "./logDefaults";

export { findNextIncompleteIndex, listIncompleteExercises } from "./sessionProgress";

// End of session
export { CelebrationView } from "./CelebrationView";
export { computeDurationMin, computeVolumeKg } from "./celebrationStats";

// Offline log and sync
export { isSameSet, recordClose, recordSet, removeSet, type OfflineSessionLog } from "./offlineSessionLog";
export {
  changeOfflineSession,
  forgetOfflineSessions,
  getOfflineSession,
  OfflineSessionError,
  openOfflineSession,
  subscribeOfflineSession,
} from "./offlineSessionStore";
export { readSessionBundle, saveSessionBundle, type SessionBundle } from "./sessionBundle";
export { OfflineSessionBanner } from "./OfflineSessionBanner";
export { useOfflineSessionSync } from "./useOfflineSessionSync";
export { useRestNotificationRouting } from "./useRestNotificationRouting";
