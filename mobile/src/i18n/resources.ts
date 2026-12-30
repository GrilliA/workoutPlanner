import { sharedResources } from "@shared/i18n";
import { authLocales } from "../features/auth";
import { coachingLocales } from "../features/coaching";

/** Every namespace of the web app: the shared ones plus one per translated module. */
export const resources = {
  it: { ...sharedResources.it, auth: authLocales.it, coaching: coachingLocales.it },
  en: { ...sharedResources.en, auth: authLocales.en, coaching: coachingLocales.en },
} as const;
