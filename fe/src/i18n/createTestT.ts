import i18next, { type Namespace, type TFunction } from "i18next";
import { SOURCE_LANGUAGE, sharedResources, type Language } from "@shared/i18n";

type ModuleLocales = { it: object; en: object };

/**
 * A `t` for Node tests of pure mappers: the module's namespace plus the shared ones, in one
 * language (Italian by default, so the expected strings stay the Italian copy). It does not
 * load `src/i18n`, whose resources import every module index and its components.
 */
export function createTestT<TNamespace extends Namespace>(
  namespace: TNamespace,
  locales: ModuleLocales,
  language: Language = SOURCE_LANGUAGE,
): TFunction<TNamespace> {
  const instance = i18next.createInstance();

  void instance.init({
    resources: {
      it: { ...sharedResources.it, [namespace as string]: locales.it },
      en: { ...sharedResources.en, [namespace as string]: locales.en },
    },
    lng: language,
    fallbackLng: SOURCE_LANGUAGE,
    defaultNS: "common",
    interpolation: { escapeValue: false },
    // The resources are in memory: `t` must work as soon as this returns.
    initAsync: false,
  });

  return instance.getFixedT(language, namespace);
}
