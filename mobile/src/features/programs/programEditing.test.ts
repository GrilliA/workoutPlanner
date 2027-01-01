import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SCHEDA_TXT_EXAMPLE, parseSchedaTxt } from "@shared/schedaTxt";
import { COMMON_EXERCISES } from "../catalog/mappers";
import { prescriptionsFromUniform, toSetPrescriptions } from "./prescriptionDraft";
import {
  describePrescriptions,
  hasEqualSets,
  withEqualSets,
  withLoad,
  withReps,
  withRest,
  withSetCount,
} from "./prescriptionEditing";
import { decodeWorkoutDraft, encodeWorkoutDraft } from "./programDraftCodec";
import {
  copyDay,
  describeDay,
  describeProgram,
  newDay,
  toggleDayWeekday,
  withMovedExercise,
  withReplacedExercise,
} from "./programEditing";
import { describeModelWeek, draftFromModel, PROGRAM_MODELS } from "./programModels";
import {
  customWorkoutDraftExercise,
  validateWorkoutDraft,
  workoutDraftFromSchedaTxt,
  type WorkoutDraft,
} from "./workoutDraft";

const [pushPullLegs] = PROGRAM_MODELS;
const weekdaysByName = (draft: WorkoutDraft) =>
  Object.fromEntries(draft.days.map((day) => [day.name, day.weekdays]));

describe("program models", () => {
  it("uses only exercises of the common list", () => {
    const knownIds = new Set(COMMON_EXERCISES.map((exercise) => exercise.id));
    const modelIds = PROGRAM_MODELS.flatMap((model) =>
      model.workouts.flatMap((workout) => workout.exerciseIds),
    );
    assert.deepEqual(modelIds.filter((id) => !knownIds.has(id)), []);
  });

  it("puts each workout on more weekdays when there are more days than workouts", () => {
    const draft = draftFromModel(pushPullLegs, [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(weekdaysByName(draft), { Push: [0, 3], Pull: [1, 4], Legs: [2, 5] });
    assert.equal(
      describeModelWeek(pushPullLegs, [0, 1, 2, 3]),
      "Push: Lun · Gio\nPull: Mar\nLegs: Mer",
    );
  });

  it("keeps every workout with no fixed day, in the order of the model", () => {
    const draft = draftFromModel(pushPullLegs, []);
    assert.deepEqual(weekdaysByName(draft), { Push: [], Pull: [], Legs: [] });
    assert.equal(draft.days[0]?.exercises[0]?.nameIt, "Panca piana");
    assert.equal(validateWorkoutDraft(draft), null);
    assert.equal(describeProgram(draft), "3 allenamenti, senza giorni fissi");
  });
});

describe("toggleDayWeekday", () => {
  const draft = draftFromModel(pushPullLegs, [0, 2, 4]);
  const pushKey = draft.days[0]?.key ?? "";

  it("gives the same workout a second weekday", () => {
    assert.deepEqual(weekdaysByName(toggleDayWeekday(draft, pushKey, 3)).Push, [0, 3]);
  });

  it("moves a weekday taken by another workout", () => {
    const moved = toggleDayWeekday(draft, pushKey, 4);
    assert.deepEqual(weekdaysByName(moved), { Push: [0, 4], Pull: [2], Legs: [] });
  });

  it("frees the weekday when it was already here", () => {
    assert.deepEqual(weekdaysByName(toggleDayWeekday(draft, pushKey, 0)).Push, []);
  });
});

describe("exercises of a day", () => {
  const day = {
    ...newDay([]),
    exercises: ["Panca", "Squat", "Stacco"].map((name, index) => ({
      ...customWorkoutDraftExercise(name, 90),
      id: index + 1,
    })),
  };
  const names = (exercises: { name: string }[]) => exercises.map((exercise) => exercise.name);
  const keyOf = (name: string) =>
    day.exercises.find((exercise) => exercise.name === name)?.key ?? "";

  it("moves one place and stops at the ends", () => {
    const later = withMovedExercise(day, keyOf("Panca"), "later");
    assert.deepEqual(names(later.exercises), ["Squat", "Panca", "Stacco"]);
    const last = withMovedExercise(day, keyOf("Stacco"), "later");
    assert.deepEqual(names(last.exercises), ["Panca", "Squat", "Stacco"]);
  });

  it("replaces an exercise without its server id, load and note", () => {
    const loaded = {
      ...day,
      exercises: day.exercises.map((exercise) => ({
        ...exercise,
        notes: "presa stretta",
        prescriptions: exercise.prescriptions.map((item) => withLoad(withReps(item, 5), 100)),
      })),
    };
    const curl = customWorkoutDraftExercise("Curl", 90);
    const [replaced] = withReplacedExercise(loaded, keyOf("Panca"), curl).exercises;
    assert.equal(replaced?.name, "Curl");
    assert.equal(replaced?.id, undefined);
    assert.equal(replaced?.notes, null);
    assert.equal(replaced?.prescriptions[0]?.reps, "5");
    assert.equal(replaced?.prescriptions[0]?.loadValue, null);
  });

  it("copies a day as a new one, with no ids and no weekdays", () => {
    const copy = copyDay({ ...day, id: 9, weekdays: [0] });
    assert.equal(copy.id, undefined);
    assert.deepEqual(copy.weekdays, []);
    assert.deepEqual(copy.exercises.map((exercise) => exercise.id), [undefined, undefined, undefined]);
    assert.equal(new Set([...copy.exercises, ...day.exercises].map((item) => item.key)).size, 6);
  });

  it("names new workouts with the first free letter", () => {
    assert.equal(newDay([{ ...day, name: "Allenamento A" }]).name, "Allenamento B");
  });

  it("estimates the time of the workout", () => {
    assert.equal(describeDay(day), "3 esercizi · circa 20 min");
    assert.equal(describeDay({ ...day, exercises: [] }), "Nessun esercizio");
  });
});

describe("prescriptions", () => {
  const sets = prescriptionsFromUniform(3, 8, 90);

  it("reads as one line", () => {
    const loaded = sets.map((item) => withLoad(item, 82.5));
    assert.equal(describePrescriptions(loaded), "3 × 8 · 82,5 kg · 90 s");
    const different = loaded.map((item, index) => withReps(item, 10 - index));
    assert.equal(describePrescriptions(different), "3 serie: 10, 9, 8");
  });

  it("adds copies of the last set and never goes under one", () => {
    const loaded = sets.map((item) => withLoad(item, 60));
    const longer = withSetCount(loaded, [], 4).prescriptions;
    assert.equal(longer.length, 4);
    assert.equal(longer[3]?.loadValue, 60);
    assert.equal(withSetCount(sets, [], 0).prescriptions.length, 1);
  });

  it("gives the sets back when typing 12 passes through 1", () => {
    const pyramid = sets.map((item, index) => withReps(item, 10 - index * 2));
    const afterOne = withSetCount(pyramid, [], 1);
    const afterTwelve = withSetCount(afterOne.prescriptions, afterOne.removed, 12);
    const reps = afterTwelve.prescriptions.map((item) => item.reps);
    assert.deepEqual(reps.slice(0, 4), ["10", "8", "6", "6"]);
    assert.equal(reps.length, 12);
  });

  it("keeps a percentage while the field is emptied, and sends no unit without a value", () => {
    const [firstSet] = sets;
    assert.ok(firstSet);
    const percent = { ...firstSet, loadValue: 80, loadUnit: "percent_1rm" as const };
    const emptied = withLoad(percent, null);
    assert.equal(toSetPrescriptions([emptied])[0]?.loadUnit, null);
    const typedAgain = withLoad(emptied, 75);
    assert.equal(typedAgain.loadValue, 75);
    assert.equal(typedAgain.loadUnit, "percent_1rm");
  });

  it("keeps the width of a range", () => {
    const [firstSet] = sets;
    assert.ok(firstSet);
    const range = { ...firstSet, repsMax: 12 };
    assert.equal(withReps(range, 9).repsMax, 13);
    assert.equal(withReps(firstSet, 0).reps, "1");
  });

  it("clears the load at zero and the rest never goes negative", () => {
    const [firstSet] = sets;
    assert.ok(firstSet);
    assert.equal(withLoad(withLoad(firstSet, 20), 0).loadValue, null);
    assert.equal(withRest(firstSet, -15).restSec, 0);
  });

  it("makes the sets equal to the first one", () => {
    const different = sets.map((item, index) => withReps(item, 10 - index));
    assert.equal(hasEqualSets(different), false);
    assert.equal(hasEqualSets(withEqualSets(different)), true);
  });
});

describe("pasted program and kept draft", () => {
  it("accepts the example of the app, rests of 180 seconds included", () => {
    const parsed = parseSchedaTxt(SCHEDA_TXT_EXAMPLE);
    assert.ok(parsed.ok);
    assert.equal(validateWorkoutDraft(workoutDraftFromSchedaTxt(parsed.value)), null);
  });

  it("reads back the draft it wrote and refuses a broken file", () => {
    const draft = draftFromModel(pushPullLegs, [0, 3]);
    assert.deepEqual(decodeWorkoutDraft(encodeWorkoutDraft(draft)), draft);
    assert.equal(decodeWorkoutDraft("{"), null);
    assert.equal(decodeWorkoutDraft('{"name":"x"}'), null);
  });
});
