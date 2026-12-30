import { sharedResources } from "@shared/i18n";
import { authLocales } from "../features/auth";

/** Every namespace of the web app: the shared ones plus one per translated module. */
export const resources = {
  it: { ...sharedResources.it, auth: authLocales.it },
  en: { ...sharedResources.en, auth: authLocales.en },
} as const;
