import {
  newDraftKey,
  type WorkoutDraft,
  type WorkoutDraftDay,
  type WorkoutDraftExercise,
} from "./workoutDraft";

/** Pure edits of the program draft. */

const SECONDS_PER_SET = 40;

export type MoveDirection = "earlier" | "later";

export function withDay(
  draft: WorkoutDraft,
  dayKey: string,
  change: (day: WorkoutDraftDay) => WorkoutDraftDay,
): WorkoutDraft {
  return {
    ...draft,
    days: draft.days.map((day) => (day.key === dayKey ? change(day) : day)),
  };
}

/**
 * A workout can take many weekdays, a weekday has one workout: picking a
 * taken one moves it here.
 */
export function toggleDayWeekday(
  draft: WorkoutDraft,
  dayKey: string,
  weekday: number,
): WorkoutDraft {
  const isAlreadyHere = draft.days.some(
    (day) => day.key === dayKey && day.weekdays.includes(weekday),
  );
  const days = draft.days.map((day) => {
    const otherWeekdays = day.weekdays.filter((value) => value !== weekday);
    const takesWeekday = day.key === dayKey && !isAlreadyHere;
    if (!takesWeekday) {
      return { ...day, weekdays: otherWeekdays };
    }
    return { ...day, weekdays: [...otherWeekdays, weekday].sort((a, b) => a - b) };
  });
  return { ...draft, days };
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** "Allenamento B": the first letter no workout uses yet. */
function newDayName(days: readonly WorkoutDraftDay[]): string {
  const usedNames = new Set(days.map((day) => day.name));
  const freeLetter = [...LETTERS].find((letter) => !usedNames.has(`Allenamento ${letter}`));
  return `Allenamento ${freeLetter ?? days.length + 1}`;
}

/** Without weekdays: the athlete picks them, so no other workout loses one. */
export function newDay(days: readonly WorkoutDraftDay[]): WorkoutDraftDay {
  return { key: newDraftKey("day"), name: newDayName(days), weekdays: [], exercises: [] };
}

const copyExercise = (exercise: WorkoutDraftExercise): WorkoutDraftExercise => ({
  ...exercise,
  key: newDraftKey("ex"),
  id: undefined,
});

/** A new workout for the server, with no weekdays: the original keeps them. */
export function copyDay(day: WorkoutDraftDay): WorkoutDraftDay {
  return {
    key: newDraftKey("day"),
    name: `${day.name} (copia)`,
    weekdays: [],
    exercises: day.exercises.map(copyExercise),
  };
}

export function withExercise(
  day: WorkoutDraftDay,
  exercise: WorkoutDraftExercise,
): WorkoutDraftDay {
  return {
    ...day,
    exercises: day.exercises.map((item) => (item.key === exercise.key ? exercise : item)),
  };
}

export function withoutExercise(day: WorkoutDraftDay, exerciseKey: string): WorkoutDraftDay {
  return { ...day, exercises: day.exercises.filter((item) => item.key !== exerciseKey) };
}

export function withExerciseCopy(day: WorkoutDraftDay, exerciseKey: string): WorkoutDraftDay {
  return {
    ...day,
    exercises: day.exercises.flatMap((item) =>
      item.key === exerciseKey ? [item, copyExercise(item)] : [item],
    ),
  };
}

/**
 * Another exercise in the same place. It keeps sets, reps and rest; load, RIR
 * and note were about the old one. Without its id the server starts a new history.
 */
export function withReplacedExercise(
  day: WorkoutDraftDay,
  exerciseKey: string,
  replacement: WorkoutDraftExercise,
): WorkoutDraftDay {
  return {
    ...day,
    exercises: day.exercises.map((item) => {
      if (item.key !== exerciseKey) {
        return item;
      }
      const prescriptions = item.prescriptions.map((prescription) => ({
        ...prescription,
        loadValue: null,
        loadUnit: null,
        rir: null,
      }));
      return { ...replacement, prescriptions };
    }),
  };
}

export function withMovedExercise(
  day: WorkoutDraftDay,
  exerciseKey: string,
  direction: MoveDirection,
): WorkoutDraftDay {
  const from = day.exercises.findIndex((item) => item.key === exerciseKey);
  const to = direction === "earlier" ? from - 1 : from + 1;
  const moved = day.exercises[from];
  const isOutOfRange = to < 0 || to >= day.exercises.length;
  if (!moved || isOutOfRange) {
    return day;
  }

  const others = day.exercises.filter((item) => item.key !== exerciseKey);
  return { ...day, exercises: [...others.slice(0, to), moved, ...others.slice(to)] };
}

/** "5 esercizi · circa 37 min": 40 seconds a set, plus the rests. */
export function describeDay(day: WorkoutDraftDay): string {
  const exerciseCount = day.exercises.length;
  if (exerciseCount === 0) {
    return "Nessun esercizio";
  }

  const seconds = day.exercises
    .flatMap((exercise) => exercise.prescriptions)
    .reduce((total, item) => total + SECONDS_PER_SET + item.restSec, 0);
  const minutes = Math.max(1, Math.round(seconds / 60));
  const exercises = exerciseCount === 1 ? "1 esercizio" : `${exerciseCount} esercizi`;
  return `${exercises} · circa ${minutes} min`;
}

/** "3 allenamenti, 6 giorni a settimana". */
export function describeProgram(draft: WorkoutDraft): string {
  const dayCount = draft.days.length;
  const workouts = dayCount === 1 ? "1 allenamento" : `${dayCount} allenamenti`;
  const weekdayCount = draft.days.flatMap((day) => day.weekdays).length;
  if (weekdayCount === 0) {
    return `${workouts}, senza giorni fissi`;
  }
  const weekdays = weekdayCount === 1 ? "1 giorno" : `${weekdayCount} giorni`;
  return `${workouts}, ${weekdays} a settimana`;
}
