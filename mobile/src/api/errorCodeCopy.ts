import i18next from "i18next";

const NO_COPY = "";

/** The copy for a backend error code in the current language, or null when there is none. */
export function translateApiErrorCode(code: string | undefined): string | null {
  if (code === undefined) {
    return null;
  }

  const copy = i18next.t(`errors:${code}`, { defaultValue: NO_COPY });
  return copy === NO_COPY ? null : copy;
}
