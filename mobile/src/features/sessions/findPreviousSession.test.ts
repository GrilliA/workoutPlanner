import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WorkoutSession } from "../../api";
import { findPreviousSession } from "./findPreviousSession";

const LEGS = 1;
const PUSH = 2;

const makeSession = (overrides: Partial<WorkoutSession>): WorkoutSession => ({
  id: 1,
  workoutId: 10,
  workoutDayId: LEGS,
  userId: 1,
  status: "completed",
  startedAt: new Date("2026-12-16T17:00:00Z"),
  completedAt: new Date("2026-12-16T18:00:00Z"),
  notes: null,
  ...overrides,
});

const today = makeSession({
  id: 9,
  status: "in_progress",
  startedAt: new Date("2026-12-30T17:00:00Z"),
  completedAt: null,
});

describe("findPreviousSession", () => {
  it("takes the last session of the same day, not the last of the plan", () => {
    const lastLegs = makeSession({ id: 4, startedAt: new Date("2026-12-23T17:00:00Z") });
    const lastPush = makeSession({
      id: 6,
      workoutDayId: PUSH,
      startedAt: new Date("2026-12-28T17:00:00Z"),
    });

    assert.equal(findPreviousSession([makeSession({}), lastLegs, lastPush, today], today)?.id, 4);
  });

  it("skips abandoned sessions and the ones after the current", () => {
    const abandoned = makeSession({
      id: 5,
      status: "abandoned",
      startedAt: new Date("2026-12-29T17:00:00Z"),
    });
    const later = makeSession({ id: 12, startedAt: new Date("2026-12-31T17:00:00Z") });

    assert.equal(findPreviousSession([abandoned, later, today], today), null);
  });

  it("matches sessions without a day when the plan has no days", () => {
    const withoutDay = makeSession({ id: 3, workoutDayId: null });
    const current = { ...today, workoutDayId: null };

    assert.equal(findPreviousSession([withoutDay, current], current)?.id, 3);
  });
});
