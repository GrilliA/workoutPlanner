export const SUPPORTED_LANGUAGES = ["it", "en"] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

/** Italian is the source language: every key exists in Italian first. */
export const SOURCE_LANGUAGE: Language = "it";

function isSupportedLanguage(code: string): code is Language {
  return SUPPORTED_LANGUAGES.some((language) => language === code);
}

/**
 * The first supported language among the device's preferred ones ("en-GB" → "en"),
 * or Italian when none is supported.
 */
export function pickSupportedLanguage(preferredTags: readonly string[]): Language {
  for (const tag of preferredTags) {
    const languageCode = tag.split("-")[0].toLowerCase();

    if (isSupportedLanguage(languageCode)) {
      return languageCode;
    }
  }

  return SOURCE_LANGUAGE;
}

/**
 * Off until every module is translated: with it on, a device in English would show
 * some screens in English and the others in Italian.
 */
export const FOLLOW_DEVICE_LANGUAGE: boolean = false;

/** The language the app starts in: the device's one, or Italian while translations are partial. */
export function chooseAppLanguage(
  deviceTags: readonly string[],
  followDevice = FOLLOW_DEVICE_LANGUAGE,
): Language {
  return followDevice ? pickSupportedLanguage(deviceTags) : SOURCE_LANGUAGE;
}
