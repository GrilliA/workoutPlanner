import type { TFunction } from "i18next";
import type { Language } from "@shared/i18n";
import type { Offer, Payment, SubscriptionState } from "@api";
import { withDatePreposition } from "@utils/romeCalendar";

type SubscriptionsT = TFunction<"subscriptions">;

/** "tra 6 giorni", "domani", "scade oggi", "scaduto da 3 giorni". */
export function formatDaysLeft(daysLeft: number, t: SubscriptionsT): string {
  if (daysLeft > 1) {
    return t("summary.daysLeft.future", { count: daysLeft });
  }

  if (daysLeft === 1) {
    return t("summary.daysLeft.tomorrow");
  }

  if (daysLeft === 0) {
    return t("summary.daysLeft.today");
  }

  if (daysLeft === -1) {
    return t("summary.daysLeft.yesterday");
  }

  return t("summary.daysLeft.past", { count: -daysLeft });
}

/** The badge of the subscription card, from the state the API computes. */
export function formatSubscriptionStatus(
  state: SubscriptionState,
  t: SubscriptionsT,
  language: Language,
): string {
  if (state.status === "paused" && state.pausedUntil !== null) {
    const date = withDatePreposition("al", state.pausedUntil, { language });
    return t("summary.status.pausedUntil", { date });
  }

  return subscriptionStatusLabel(state.status, t);
}

/** The status alone, "Senza abbonamento" without one: the clients list pill. */
export function subscriptionStatusLabel(
  status: SubscriptionState["status"] | "none",
  t: SubscriptionsT,
): string {
  return t(`summary.status.${status}`);
}

/**
 * The offer line of the card. `offers` is undefined when the price list did not load: the
 * name is unknown, which is not the same as an offer that no longer exists.
 */
export function formatOfferName(
  offerId: number | null,
  offers: Offer[] | undefined,
  t: SubscriptionsT,
): string {
  if (offers === undefined) {
    return "—";
  }

  const offer = offers.find((candidate) => candidate.id === offerId);

  if (offer === undefined) {
    return t("summary.offerGone");
  }

  return offerLabel(offer, t);
}

/** The offer name, marked when it is archived. */
export function offerLabel(offer: Offer, t: SubscriptionsT): string {
  if (offer.archivedAt === null) {
    return offer.name;
  }

  return t("summary.archivedOffer", { name: offer.name });
}

/**
 * Whole calendar months from the start to today; 0 before the first month is over.
 * A start on the 31st completes its month on the last day of a shorter one, as `addPeriods`
 * does in the API (31 January → 28 February).
 */
export function monthsSince(startedOn: string, today: string): number {
  const [startYear, startMonth, startDay] = startedOn.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = today.split("-").map(Number);
  const monthDifference = (todayYear - startYear) * 12 + (todayMonth - startMonth);
  const daysInTodayMonth = new Date(Date.UTC(todayYear, todayMonth, 0)).getUTCDate();
  const monthlyDay = Math.min(startDay, daysInTodayMonth);
  const isMonthIncomplete = todayDay < monthlyDay;
  const months = isMonthIncomplete ? monthDifference - 1 : monthDifference;

  return Math.max(months, 0);
}

export function formatMonthCount(months: number, t: SubscriptionsT): string {
  if (months === 0) {
    return t("summary.months.none");
  }

  return t("summary.months.count", { count: months });
}

export function totalPaidCents(payments: Payment[]): number {
  return payments.reduce((total, payment) => total + payment.amountCents, 0);
}
