import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameExercise } from "./exerciseIdentity";

test("the same catalog entry is the same exercise, whatever the name", () => {
  const before = { name: "Barbell Bench Press", catalogId: "Bench" };
  assert.equal(isSameExercise(before, { name: "Panca piana", catalogId: "Bench" }), true);
});

test("linking an exercise to the catalog keeps it when the name does not change", () => {
  const before = { name: "Panca  piana", catalogId: null };
  assert.equal(isSameExercise(before, { name: "panca piana", catalogId: "Bench" }), true);
});

test("another catalog entry is another exercise", () => {
  const before = { name: "Panca piana", catalogId: "Bench" };
  assert.equal(isSameExercise(before, { name: "Curl", catalogId: "Curl" }), false);
});

test("a custom exercise with another name is another exercise", () => {
  const before = { name: "Panca", catalogId: null };
  assert.equal(isSameExercise(before, { name: "Curl", catalogId: null }), false);
});
