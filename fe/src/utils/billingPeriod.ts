import type { TFunction } from "i18next";
import type { PeriodUnit } from "@api";

/** How long an offer or a subscription lasts before it renews. */
export type BillingPeriod = {
  periodUnit: PeriodUnit;
  periodCount: number;
};

// The billing copy lives in the subscriptions namespace: offers and subscriptions are theirs.
type SubscriptionsT = TFunction<"subscriptions">;

/** "1 mese", "3 mesi", "1 settimana", "12 settimane". */
export function formatDuration(period: BillingPeriod, t: SubscriptionsT): string {
  return t(`billing.duration.${period.periodUnit}`, { count: period.periodCount });
}

/** "ogni mese", "ogni 3 mesi", "ogni settimana", "ogni 12 settimane". */
export function formatEveryPeriod(period: BillingPeriod, t: SubscriptionsT): string {
  if (period.periodCount === 1) {
    return t(`billing.every.${period.periodUnit}`);
  }

  return t(`billing.every.${period.periodUnit}s`, { count: period.periodCount });
}

/** Price list column: "Ricorrente" or "Una tantum". */
export function formatRenewalKind(isRecurring: boolean, t: SubscriptionsT): string {
  return isRecurring ? t("billing.recurring") : t("billing.oneOff");
}

/** Subscription card: "Ogni mese", "Ogni 3 mesi" or "Una tantum". */
export function formatRenewalSchedule(
  period: BillingPeriod & { isRecurring: boolean },
  t: SubscriptionsT,
): string {
  if (!period.isRecurring) {
    return t("billing.oneOff");
  }

  if (period.periodCount === 1) {
    return t(`billing.schedule.${period.periodUnit}`);
  }

  return t(`billing.schedule.${period.periodUnit}s`, { count: period.periodCount });
}
