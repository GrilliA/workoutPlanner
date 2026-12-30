// Public API of the subscriptions module. Outside src/modules/subscriptions import only from here.
export { coachSubscriptionsRouter, findClientAthleteId } from "./routes";
export { athleteCoachingFrom } from "./services/athleteCoaching";
export type { AthleteCoaching } from "./services/athleteCoaching";
export { addPeriods, daysBetween, hasSubscriptionEnded, subscriptionState } from "./services/subscription";
export type { PauseDates, SubscriptionStatus } from "./services/subscription";
export {
  athleteHasSubscriptions,
  deleteRegisterOfCoach,
  endOpenSubscription,
  loadAthleteCoaching,
  loadSubscriptionDetail,
} from "./services/subscriptionAccess";
