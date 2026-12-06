import { z } from "zod";
import { weekdaySchema } from "./workoutday";

export const scheduleDayRefSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const workoutScheduleSchema = z.object({
  date: z.string(),
  weekday: weekdaySchema,
  workoutDay: scheduleDayRefSchema.nullable(),
  source: z.enum(["override", "schedule", "default"]).nullable(),
});

export const scheduleOverrideRequestSchema = z.object({
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  workoutDayId: z.number().int().positive(),
});

export const scheduleOverrideResponseSchema = z.object({
  scheduledDate: z.string(),
  workoutDayId: z.number(),
  workoutDayName: z.string(),
});

export type WorkoutSchedule = z.infer<typeof workoutScheduleSchema>;
export type ScheduleOverrideInput = z.input<typeof scheduleOverrideRequestSchema>;
