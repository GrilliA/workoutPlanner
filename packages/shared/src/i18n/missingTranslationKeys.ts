type TranslationTree = { readonly [key: string]: string | TranslationTree };

/** Dotted paths of the strings in `source` that `target` does not have. */
export function missingTranslationKeys(
  source: TranslationTree,
  target: TranslationTree,
  pathPrefix = "",
): string[] {
  return Object.entries(source).flatMap(([key, sourceValue]) => {
    const path = `${pathPrefix}${key}`;
    const targetValue = target[key];

    if (typeof sourceValue === "string") {
      return typeof targetValue === "string" ? [] : [path];
    }

    if (targetValue === undefined || typeof targetValue === "string") {
      return [path];
    }

    return missingTranslationKeys(sourceValue, targetValue, `${path}.`);
  });
}
