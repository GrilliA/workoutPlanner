import {
  getSession,
  getSessionsByWorkout,
  type LoggedSet,
  type WorkoutSession,
} from "../../api";
import { findPreviousSession } from "./findPreviousSession";
import { groupSetsByExercise } from "./groupSetsByExercise";

/** Serie dell'ultima volta che l'atleta ha fatto lo stesso giorno della scheda. */
export async function loadPreviousSetsByExercise(
  current: WorkoutSession,
): Promise<Map<number, LoggedSet[]>> {
  try {
    const sessions = await getSessionsByWorkout(current.workoutId);
    const previous = findPreviousSession(sessions, current);

    if (!previous) {
      return new Map();
    }

    const full = await getSession(previous.id);
    return groupSetsByExercise(full.sets);
  } catch {
    return new Map();
  }
}
