import { COMMON_EXERCISES } from "../catalog/mappers";
import { DEFAULT_REST_SEC } from "./prescriptionDraft";
import { describeWeekdays } from "./weekdays";
import {
  DEFAULT_WORKOUT_TYPE,
  newDraftKey,
  workoutDraftExerciseFromCatalog,
  type WorkoutDraft,
} from "./workoutDraft";

type ModelWorkout = {
  name: string;
  /** Ids of `COMMON_EXERCISES`. */
  exerciseIds: readonly string[];
};

export type ProgramModel = {
  id: string;
  title: string;
  description: string;
  /** Name given to the program. */
  programName: string;
  workouts: readonly ModelWorkout[];
};

/** Where a new program can start from. Sets start at 3 × 10 for every exercise. */
export const PROGRAM_MODELS: readonly [ProgramModel, ...ProgramModel[]] = [
  {
    id: "push-pull-legs",
    title: "Push, Pull, Legs",
    description: "Spinta, tirata e gambe in giorni separati",
    programName: "Push, Pull, Legs",
    workouts: [
      {
        name: "Push",
        exerciseIds: [
          "Barbell_Bench_Press_-_Medium_Grip",
          "Incline_Dumbbell_Press",
          "Barbell_Shoulder_Press",
          "Side_Lateral_Raise",
          "Triceps_Pushdown",
        ],
      },
      {
        name: "Pull",
        exerciseIds: [
          "Wide-Grip_Lat_Pulldown",
          "Bent_Over_Barbell_Row",
          "Seated_Cable_Rows",
          "Face_Pull",
          "Barbell_Curl",
        ],
      },
      {
        name: "Legs",
        exerciseIds: [
          "Barbell_Squat",
          "Romanian_Deadlift",
          "Leg_Press",
          "Lying_Leg_Curls",
          "Standing_Calf_Raises",
        ],
      },
    ],
  },
  {
    id: "full-body",
    title: "Tutto il corpo",
    description: "Ogni volta un po' di tutto, ideale per iniziare",
    programName: "Tutto il corpo",
    workouts: [
      {
        name: "Corpo A",
        exerciseIds: [
          "Barbell_Squat",
          "Barbell_Bench_Press_-_Medium_Grip",
          "Wide-Grip_Lat_Pulldown",
          "Side_Lateral_Raise",
        ],
      },
      {
        name: "Corpo B",
        exerciseIds: [
          "Leg_Press",
          "Barbell_Shoulder_Press",
          "Bent_Over_Barbell_Row",
          "Triceps_Pushdown",
        ],
      },
    ],
  },
  {
    id: "blank",
    title: "Da zero",
    description: "Un allenamento vuoto, scegli tu gli esercizi",
    programName: "La mia scheda",
    workouts: [{ name: "Allenamento A", exerciseIds: [] }],
  },
];

/** The chosen weekdays go round the workouts: 6 days on 3 workouts is twice each. */
const weekdaysOfWorkout = (
  model: ProgramModel,
  weekdays: readonly number[],
  workoutIndex: number,
): number[] =>
  weekdays.filter((_, position) => position % model.workouts.length === workoutIndex);

export function draftFromModel(
  model: ProgramModel,
  weekdays: readonly number[],
): WorkoutDraft {
  const days = model.workouts.map((workout, index) => ({
    key: newDraftKey("day"),
    name: workout.name,
    weekdays: weekdaysOfWorkout(model, weekdays, index),
    exercises: COMMON_EXERCISES.filter((exercise) => workout.exerciseIds.includes(exercise.id))
      .sort((a, b) => workout.exerciseIds.indexOf(a.id) - workout.exerciseIds.indexOf(b.id))
      .map((exercise) => workoutDraftExerciseFromCatalog(exercise, DEFAULT_REST_SEC)),
  }));
  return {
    name: model.programName,
    defaultRestSec: DEFAULT_REST_SEC,
    workoutType: DEFAULT_WORKOUT_TYPE,
    days,
  };
}

/** One line per workout, "Push: Lun · Gio": what the model does with those weekdays. */
export function describeModelWeek(
  model: ProgramModel,
  weekdays: readonly number[],
): string {
  if (weekdays.length === 0) {
    return "Decidi tu ogni volta quale fare";
  }
  return model.workouts
    .map(
      (workout, index) =>
        `${workout.name}: ${describeWeekdays(weekdaysOfWorkout(model, weekdays, index))}`,
    )
    .join("\n");
}
