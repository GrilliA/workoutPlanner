import { z } from "zod";
import { loadUnitSchema } from "../../api/schemas/exercise";
import { REST_SEC_OPTIONS, WORKOUT_TYPE_OPTIONS } from "../../api/schemas/workout";
import type { WorkoutDraft } from "./workoutDraft";

const prescriptionSchema = z.object({
  key: z.string(),
  reps: z.string(),
  restSec: z.number(),
  repsMax: z.number().nullable(),
  loadValue: z.number().nullable(),
  loadUnit: loadUnitSchema.nullable(),
  rir: z.number().nullable(),
});

const exerciseSchema = z.object({
  key: z.string(),
  id: z.number().optional(),
  catalogId: z.string().nullable(),
  name: z.string(),
  nameIt: z.string().nullable(),
  nameEn: z.string().nullable(),
  imageUrl: z.string().nullable(),
  imageUrlEnd: z.string().nullable(),
  notes: z.string().nullable(),
  prescriptions: z.array(prescriptionSchema),
});

const daySchema = z.object({
  key: z.string(),
  id: z.number().optional(),
  name: z.string(),
  weekdays: z.array(z.number()),
  exercises: z.array(exerciseSchema),
});

const draftSchema: z.ZodType<WorkoutDraft> = z.object({
  name: z.string(),
  defaultRestSec: z.literal(REST_SEC_OPTIONS),
  workoutType: z.enum(WORKOUT_TYPE_OPTIONS),
  days: z.array(daySchema).min(1),
});

export const encodeWorkoutDraft = (draft: WorkoutDraft): string => JSON.stringify(draft);

/** Null when the file is broken or written by a version with another shape. */
export function decodeWorkoutDraft(text: string): WorkoutDraft | null {
  try {
    const parsed = draftSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
