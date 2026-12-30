import { LOCALE_TAGS, SOURCE_LANGUAGE, type Language } from "@shared/i18n";

// Money travels as integer cents (0..1_000_000, the API limit); the coach types and reads euros.
const MAX_CENTS = 1_000_000;
const CENTS_PER_EURO = 100;

// Digits, then at most 2 decimals after a comma or a point. A thousands separator
// ("1.000", "1.000,50") does not fit, so "1.000" is never read as one euro.
const EURO_AMOUNT_PATTERN = /^(\d+)(?:[.,](\d{1,2}))?$/;

const NON_BREAKING_SPACE = "\u00a0";

/** Why a typed amount was refused; the form turns it into copy (`amount.<reason>`). */
export type AmountError = "empty" | "format" | "range";

type ParsedAmount = { ok: true; cents: number } | { ok: false; error: AmountError };

export function parseEurosToCents(text: string): ParsedAmount {
  const trimmed = text.trim();

  if (trimmed === "") {
    return { ok: false, error: "empty" };
  }

  const match = EURO_AMOUNT_PATTERN.exec(trimmed);

  if (match === null) {
    return { ok: false, error: "format" };
  }

  const euros = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = euros * CENTS_PER_EURO + fraction;

  if (cents > MAX_CENTS) {
    return { ok: false, error: "range" };
  }

  return { ok: true, cents };
}

const formatEuroNumber = (
  cents: number,
  useGrouping: boolean,
  language: Language = SOURCE_LANGUAGE,
): string => {
  const hasCents = cents % CENTS_PER_EURO !== 0;
  const formatter = new Intl.NumberFormat(LOCALE_TAGS[language], {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
    useGrouping,
  });

  return formatter.format(cents / CENTS_PER_EURO);
};

/**
 * 8000 → "80 €", 8050 → "80,50 €"; English puts the sign first: "€80.50". The space does not
 * break, so the sign stays with the number.
 */
export function formatEuros(cents: number, language: Language = SOURCE_LANGUAGE): string {
  const number = formatEuroNumber(cents, true, language);

  if (language === "en") {
    return `€${number}`;
  }

  return `${number}${NON_BREAKING_SPACE}€`;
}

/**
 * The value to prefill an amount field with: 8050 → "80,50" ("80.50" in English), no grouping,
 * no sign. `parseEurosToCents` reads both separators back.
 */
export function formatCentsAsInput(cents: number, language: Language = SOURCE_LANGUAGE): string {
  return formatEuroNumber(cents, false, language);
}

const EUROS_PER_THOUSAND = 1000;
const thousandsFormatter = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });

/** Whole euros, thousands as "k": 34550 → "346 €", 123000 → "1,2k €". Short enough to sit above a bar. */
export function formatCompactEuros(cents: number): string {
  const euros = Math.round(cents / CENTS_PER_EURO);

  if (euros < EUROS_PER_THOUSAND) {
    return `${euros}${NON_BREAKING_SPACE}€`;
  }

  return `${thousandsFormatter.format(euros / EUROS_PER_THOUSAND)}k${NON_BREAKING_SPACE}€`;
}
