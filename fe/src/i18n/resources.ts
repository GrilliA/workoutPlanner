import { sharedResources } from "@shared/i18n";
import { authLocales } from "@features/auth";
import { coachingLocales } from "@features/coaching";
import { subscriptionsLocales } from "@features/subscriptions";

/** Every namespace of the web app: the shared ones plus one per translated module. */
export const resources = {
  it: { ...sharedResources.it, auth: authLocales.it, coaching: coachingLocales.it, subscriptions: subscriptionsLocales.it },
  en: { ...sharedResources.en, auth: authLocales.en, coaching: coachingLocales.en, subscriptions: subscriptionsLocales.en },
} as const;
