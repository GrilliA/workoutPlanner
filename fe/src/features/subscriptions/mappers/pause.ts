import type { TFunction } from "i18next";
import type { Language } from "@shared/i18n";
import { addRomeDays, daysBetweenDateKeys, withDatePreposition } from "@utils/romeCalendar";

type SubscriptionsT = TFunction<"subscriptions">;

export type PauseDates = {
  startsOn: string;
  endsOn: string;
};

const MAX_PAUSE_DAYS = 180;
const MAX_PAUSE_DAYS_AGO = 31;

/** Both the first and the last day count, as in `pauseLengthDays` of be/src/services/subscription.ts. */
function pauseLengthDays(pause: PauseDates): number {
  return daysBetweenDateKeys(pause.startsOn, pause.endsOn) + 1;
}

const dayOfMonth = (dateKey: string): number => Number(dateKey.slice(8, 10));

/**
 * Copy of `applyPause` (be/src/services/subscription.ts), so the coach sees the new
 * "paid through" before saving. Paid days inside the pause are enjoyed after it; a paid
 * period that ends before the pause has none, so nothing moves.
 */
export function previewPause(input: {
  paidThrough: string;
  billingDay: number;
  pause: PauseDates;
}): { paidThrough: string; billingDay: number } {
  const isPaidIntoPause = input.paidThrough >= input.pause.startsOn;

  if (!isPaidIntoPause) {
    return { paidThrough: input.paidThrough, billingDay: input.billingDay };
  }

  const shiftedPaidThrough = addRomeDays(input.paidThrough, pauseLengthDays(input.pause));

  return { paidThrough: shiftedPaidThrough, billingDay: dayOfMonth(shiftedPaidThrough) };
}

/** The sentence of the pause preview. */
export function describePausePreview(
  subscription: { paidThrough: string; billingDay: number },
  pause: PauseDates,
  t: SubscriptionsT,
  language: Language,
): string {
  const lengthText = t("pause.preview.length", { count: pauseLengthDays(pause) });
  const preview = previewPause({ ...subscription, pause });
  const { paidThrough } = subscription;

  if (preview.paidThrough === paidThrough) {
    const date = withDatePreposition("il", paidThrough, { language });
    return t("pause.preview.unchanged", { length: lengthText, date });
  }

  const from = withDatePreposition("dal", paidThrough, { language });
  const to = withDatePreposition("al", preview.paidThrough, { language });

  return t("pause.preview.moves", { length: lengthText, from, to });
}

/** The checks the API makes on a new pause, with its copy; null when the dates are fine. */
export function pauseDatesError(
  pause: PauseDates,
  context: { today: string; startedOn: string },
  t: SubscriptionsT,
): string | null {
  if (pause.endsOn < pause.startsOn) {
    return t("pause.errors.endBeforeStart");
  }

  if (pause.startsOn < addRomeDays(context.today, -MAX_PAUSE_DAYS_AGO)) {
    return t("pause.errors.startTooOld");
  }

  if (pauseLengthDays(pause) > MAX_PAUSE_DAYS) {
    return t("pause.errors.tooLong");
  }

  if (pause.startsOn < context.startedOn) {
    return t("pause.errors.beforeSubscription");
  }

  return null;
}
