import { z } from "zod";

export const apiErrorSchema = z.object({
  error: z.string(),
  /** Present on endpoints already translated by code (see packages/shared/src/i18n). */
  code: z.string().optional(),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
