import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pickWorkoutDayForDate } from "./workoutSchedule";

describe("pickWorkoutDayForDate", () => {
  const baseInput = {
    dateKey: "2026-07-14",
    weekday: 1 as const,
    overrides: [],
    weekdayDays: [],
    days: [
      { id: 10, name: "Giorno A" },
      { id: 20, name: "Giorno B" },
    ],
  };

  it("prefers an override over the weekday schedule", () => {
    const resolved = pickWorkoutDayForDate({
      ...baseInput,
      overrides: [
        {
          scheduledDate: "2026-07-14",
          workoutDayId: 20,
          workoutDayName: "Giorno B",
        },
      ],
      weekdayDays: [
        {
          weekday: 1,
          workoutDayId: 10,
          workoutDayName: "Giorno A",
          sortOrder: 0,
        },
      ],
    });

    assert.deepEqual(resolved, {
      workoutDayId: 20,
      workoutDayName: "Giorno B",
      source: "override",
    });
  });

  it("breaks weekday ties by sortOrder then workoutDayId", () => {
    const resolved = pickWorkoutDayForDate({
      ...baseInput,
      weekdayDays: [
        {
          weekday: 1,
          workoutDayId: 20,
          workoutDayName: "Giorno B",
          sortOrder: 1,
        },
        {
          weekday: 1,
          workoutDayId: 10,
          workoutDayName: "Giorno A",
          sortOrder: 0,
        },
        {
          weekday: 1,
          workoutDayId: 5,
          workoutDayName: "Giorno C",
          sortOrder: 0,
        },
      ],
    });

    assert.deepEqual(resolved, {
      workoutDayId: 5,
      workoutDayName: "Giorno C",
      source: "schedule",
    });
  });

  it("falls back to the single day when nothing matches", () => {
    const resolved = pickWorkoutDayForDate({
      ...baseInput,
      days: [{ id: 30, name: "Unico" }],
    });

    assert.deepEqual(resolved, {
      workoutDayId: 30,
      workoutDayName: "Unico",
      source: "default",
    });
  });

  it("returns null when a multi-day workout has no match", () => {
    assert.equal(pickWorkoutDayForDate(baseInput), null);
  });
});
