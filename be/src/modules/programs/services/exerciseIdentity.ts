export type ExerciseIdentity = {
  name: string;
  catalogId?: string | null;
};

const normalizedName = (exercise: ExerciseIdentity): string =>
  exercise.name.trim().replace(/\s+/g, " ").toLowerCase();

/**
 * Whether an edited exercise is still the one its logged sets belong to.
 * Same catalog entry or same name: linking "Panca" to the catalog keeps the
 * history, turning it into "Curl" does not.
 */
export function isSameExercise(before: ExerciseIdentity, after: ExerciseIdentity): boolean {
  const hasSameCatalogEntry = before.catalogId != null && before.catalogId === after.catalogId;
  return hasSameCatalogEntry || normalizedName(before) === normalizedName(after);
}
