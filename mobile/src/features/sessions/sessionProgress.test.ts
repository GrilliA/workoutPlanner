import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Exercise } from "../../api";
import type { SetSummary } from "../../api/schemas";
import { findNextIncompleteIndex, listIncompleteExercises } from "./sessionProgress";

const makeExercise = (id: number): Exercise =>
  ({ id, name: `Exercise ${id}`, sets: 1, reps: 8, setPrescriptions: [] }) as unknown as Exercise;

const oneSet = (exerciseId: number): SetSummary[] => [
  { exerciseId, setNumber: 1, reps: 8, weightKg: 50, rir: null } as SetSummary,
];

const exercises = [makeExercise(1), makeExercise(2), makeExercise(3)];

describe("listIncompleteExercises", () => {
  it("lists what is still to do", () => {
    const done = new Map([[2, oneSet(2)]]);
    assert.deepEqual(
      listIncompleteExercises(exercises, done).map((exercise) => exercise.id),
      [1, 3],
    );
  });
});

describe("findNextIncompleteIndex", () => {
  it("goes forward first", () => {
    assert.equal(findNextIncompleteIndex(exercises, new Map([[1, oneSet(1)]]), 0), 1);
  });

  it("comes back to a skipped exercise after the last one", () => {
    const done = new Map([
      [1, oneSet(1)],
      [3, oneSet(3)],
    ]);
    assert.equal(findNextIncompleteIndex(exercises, done, 2), 1);
  });

  it("is -1 when everything is done", () => {
    const done = new Map(exercises.map(({ id }) => [id, oneSet(id)]));
    assert.equal(findNextIncompleteIndex(exercises, done, 2), -1);
  });
});
