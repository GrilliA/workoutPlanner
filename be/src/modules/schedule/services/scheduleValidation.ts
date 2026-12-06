import { parseScheduledDate } from "../../../utils/romeCalendar";

export type ScheduleOverrideInput = {
  scheduledDate: string;
  workoutDayId: number;
};

export const validateScheduleOverrideInput = (
  body: unknown,
):
  | { ok: true; value: ScheduleOverrideInput }
  | { ok: false; error: string } => {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request body" };
  }

  const input = body as Record<string, unknown>;
  const scheduledDate = parseScheduledDate(input.scheduledDate);

  if (!scheduledDate) {
    return { ok: false, error: "scheduledDate must be YYYY-MM-DD" };
  }

  const workoutDayId = Number(input.workoutDayId);

  if (!Number.isInteger(workoutDayId) || workoutDayId < 1) {
    return { ok: false, error: "workoutDayId must be a positive integer" };
  }

  return { ok: true, value: { scheduledDate, workoutDayId } };
};
