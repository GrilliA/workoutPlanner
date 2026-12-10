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
