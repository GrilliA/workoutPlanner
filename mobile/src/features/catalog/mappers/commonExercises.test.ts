import assert from "node:assert/strict";
import { it } from "node:test";
import catalogExercises from "../../../../../packages/shared/src/schedaTxt/catalogPromptExercises.json";
import { COMMON_EXERCISES } from "./commonExercises";

it("lists exercises of the catalog, each once, with the catalog names", () => {
  const catalogById = new Map(catalogExercises.map((exercise) => [exercise.id, exercise]));

  for (const exercise of COMMON_EXERCISES) {
    const catalogExercise = catalogById.get(exercise.id);
    assert.equal(catalogExercise?.name, exercise.name, exercise.id);
    assert.equal(catalogExercise?.nameIt, exercise.nameIt, exercise.id);
  }

  const ids = COMMON_EXERCISES.map((exercise) => exercise.id);
  assert.equal(new Set(ids).size, ids.length);
});
