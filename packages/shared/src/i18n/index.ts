// Copy shared by the web and the mobile app: common UI words and the API error codes.
// Each app registers these as the `common` and `errors` namespaces next to its module namespaces.
import commonEn from "./locales/en/common.json";
import commonIt from "./locales/it/common.json";
import errorsEn from "./locales/en/errors.json";
import errorsIt from "./locales/it/errors.json";

export {
  LOCALE_TAGS,
  SOURCE_LANGUAGE,
  chooseAppLanguage,
  pickSupportedLanguage,
  type Language,
} from "./languages";
export { missingTranslationKeys } from "./missingTranslationKeys";

export const sharedResources = {
  it: { common: commonIt, errors: errorsIt },
  en: { common: commonEn, errors: errorsEn },
} as const;
