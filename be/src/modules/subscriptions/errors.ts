import type { ApiErrorBody } from "../../utils/commonErrors";

// Codes of the messages the validators build: the field or the limit stays in `error`, the
// copy is one per code. A field validator takes its code from the caller (amounts, dates).
export const SUBSCRIPTION_VALIDATION_CODES = {
  nameTooLong: "subscriptions.nameTooLong",
  noteTooLong: "subscriptions.noteTooLong",
  paymentMethod: "subscriptions.paymentMethod",
  pauseTooLong: "subscriptions.pauseTooLong",
  pauseStartTooOld: "subscriptions.pauseStartTooOld",
  amountRange: "subscriptions.amountRange",
  periodRange: "subscriptions.periodRange",
  paymentPeriodsRange: "subscriptions.paymentPeriodsRange",
  invalidDate: "subscriptions.invalidDate",
  invalidText: "subscriptions.invalidText",
  invalidRequest: "subscriptions.invalidRequest",
} as const;

export const SUBSCRIPTIONS_ERRORS = {
  invalidRequest: { error: "Invalid request body", code: "subscriptions.invalidRequest" },
  noFields: { error: "At least one field is required", code: "subscriptions.noFields" },
  nameRequired: { error: "name is required", code: "subscriptions.nameRequired" },
  periodUnit: { error: "periodUnit must be month or week", code: "subscriptions.periodRange" },
  offerIdRequired: { error: "offerId is required", code: "subscriptions.offerIdRequired" },
  invalidOfferId: { error: "Invalid offer id", code: "subscriptions.invalidOfferId" },
  invalidPaymentId: { error: "Invalid payment id", code: "subscriptions.invalidPaymentId" },
  paymentStart: { error: "start must be paid_through or paid_on", code: "subscriptions.paymentStart" },
  offerNotFound: { error: "Offer not found", code: "subscriptions.offerNotFound" },
  offerArchived: { error: "Offer is archived", code: "subscriptions.offerArchived" },
  subscriptionExists: { error: "Subscription already exists", code: "subscriptions.subscriptionExists" },
  subscriptionNotFound: { error: "Subscription not found", code: "subscriptions.subscriptionNotFound" },
  subscriptionEnded: { error: "Subscription has ended", code: "subscriptions.subscriptionEnded" },
  paymentNotFound: { error: "Payment not found", code: "subscriptions.paymentNotFound" },
  onlyLatestPayment: { error: "Only the latest payment can be undone", code: "subscriptions.onlyLatestPayment" },
  onlyLatestChange: { error: "Only the latest change can be undone", code: "subscriptions.onlyLatestChange" },
  paidThroughOutOfRange: { error: "Resulting paidThrough is out of range", code: "subscriptions.paidThroughOutOfRange" },
  paymentShortensPeriod: { error: "Payment would shorten the paid period", code: "subscriptions.paymentShortensPeriod" },
  paidThroughBeforeStart: { error: "paidThrough must be on or after startedOn", code: "subscriptions.paidThroughBeforeStart" },
  endedBeforeStart: { error: "endedOn must be on or after startedOn", code: "subscriptions.endedBeforeStart" },
  paidThroughFixed: { error: "paidThrough cannot be changed after creation", code: "subscriptions.paidThroughFixed" },
  paidOnInFuture: { error: "paidOn must not be in the future", code: "subscriptions.paidOnInFuture" },
  noteNotText: { error: "note must be a string or null", code: "subscriptions.invalidRequest" },
  pauseEndBeforeStart: { error: "endsOn must be on or after startsOn", code: "subscriptions.pauseEndBeforeStart" },
  pauseBeforeSubscription: { error: "startsOn must be on or after startedOn", code: "subscriptions.pauseBeforeSubscription" },
  activePauseExists: { error: "Subscription already has an active pause", code: "subscriptions.activePauseExists" },
  pauseOverlap: { error: "Pause overlaps another pause", code: "subscriptions.pauseOverlap" },
  pauseEnded: { error: "Pause has already ended", code: "subscriptions.pauseEnded" },
  noActivePause: { error: "No active pause", code: "subscriptions.noActivePause" },
} as const satisfies Record<string, ApiErrorBody>;

/** Every code the module sends, for the copy test. */
export const SUBSCRIPTION_ERROR_CODES: readonly string[] = [
  ...Object.values(SUBSCRIPTION_VALIDATION_CODES),
  ...Object.values(SUBSCRIPTIONS_ERRORS).map((body) => body.code),
];
