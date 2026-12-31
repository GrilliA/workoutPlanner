import type { Exercise } from "../../api";
import type { SetSummary } from "../../api/schemas";
import { isExerciseComplete } from "./logDefaults";

type SetsByExercise = ReadonlyMap<number, readonly SetSummary[]>;

export function listIncompleteExercises(
  exercises: readonly Exercise[],
  setsByExercise: SetsByExercise,
): Exercise[] {
  return exercises.filter(
    (exercise) =>
      !isExerciseComplete(exercise, setsByExercise.get(exercise.id)?.length ?? 0),
  );
}

/** The next exercise to do after the given one; back to a skipped one at the end, -1 when all are done. */
export function findNextIncompleteIndex(
  exercises: readonly Exercise[],
  setsByExercise: SetsByExercise,
  fromIndex: number,
): number {
  const incomplete = listIncompleteExercises(exercises, setsByExercise);
  const next =
    incomplete.find((exercise) => exercises.indexOf(exercise) > fromIndex) ?? incomplete[0];

  return next ? exercises.indexOf(next) : -1;
}
