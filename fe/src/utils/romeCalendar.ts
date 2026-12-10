import { LOCALE_TAGS, SOURCE_LANGUAGE, type Language } from "@shared/i18n";

const ROME_TIME_ZONE = "Europe/Rome";

export const WEEKDAY_LABELS_SHORT = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"] as const;

export type RomeWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const toRomeDateKey = (date: Date): string =>
  date.toLocaleDateString("en-CA", { timeZone: ROME_TIME_ZONE });

export const getRomeWeekday = (date: Date): RomeWeekday => {
  const weekdayLabel = date.toLocaleDateString("en-US", {
    timeZone: ROME_TIME_ZONE,
    weekday: "short",
  });

  const map: Record<string, RomeWeekday> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };

  return map[weekdayLabel] ?? 0;
};

// A `YYYY-MM-DD` key is a calendar day, not an instant: it is read and formatted in UTC,
// so the browser time zone can never move it to the day before.
const dateKeyToUtc = (dateKey: string): Date => new Date(`${dateKey}T00:00:00Z`);

export const addRomeDays = (dateKey: string, days: number): string => {
  const utcDate = dateKeyToUtc(dateKey);
  utcDate.setUTCDate(utcDate.getUTCDate() + days);

  return utcDate.toISOString().slice(0, 10);
};

export const buildRomeWeekDateKeys = (reference = new Date()): string[] => {
  const todayKey = toRomeDateKey(reference);
  const weekday = getRomeWeekday(reference);
  const mondayKey = addRomeDays(todayKey, -weekday);

  return Array.from({ length: 7 }, (_, index) => addRomeDays(mondayKey, index));
};

export const getDayNumberFromDateKey = (dateKey: string): number => Number(dateKey.slice(8, 10));

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EARLIEST_DATE_KEY = "2000-01-01";
const LATEST_DATE_KEY = "2099-12-31";
const MILLISECONDS_PER_DAY = 86_400_000;

/** Today in Europe/Rome, the "today" of the API. */
export const todayInRome = (): string => toRomeDateKey(new Date());

/** The Rome day of an instant from the API ("2026-12-04T22:30:00Z" → "04 dic 2026"). */
export const formatInstantDate = (instant: string): string =>
  new Date(instant).toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: ROME_TIME_ZONE,
  });

/** A real calendar day between 2000 and 2099, the range the API accepts. */
export const isValidDateKey = (value: string): boolean => {
  if (!DATE_KEY_PATTERN.test(value)) {
    return false;
  }

  // "2026-02-30" is a valid Date (2 March): the day is real only if it formats back unchanged.
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDay =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return isRealDay && value >= EARLIEST_DATE_KEY && value <= LATEST_DATE_KEY;
};

/** Days from `from` to `to`, negative when `to` comes first. */
export const daysBetweenDateKeys = (from: string, to: string): number =>
  Math.round((dateKeyToUtc(to).getTime() - dateKeyToUtc(from).getTime()) / MILLISECONDS_PER_DAY);

// One formatter per language and style: building an Intl formatter costs more than using it.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

const dateFormatterFor = (
  language: Language,
  style: "long" | "short" | "shortWithYear",
): Intl.DateTimeFormat => {
  const cacheKey = `${language}:${style}`;
  const cached = dateFormatters.get(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const options: Record<typeof style, Intl.DateTimeFormatOptions> = {
    long: { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
    short: { day: "numeric", month: "short", timeZone: "UTC" },
    shortWithYear: { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" },
  };
  const formatter = new Intl.DateTimeFormat(LOCALE_TAGS[language], options[style]);
  dateFormatters.set(cacheKey, formatter);
  return formatter;
};

/** "2026-10-28" → "28 ottobre 2026" (English: "28 October 2026"). */
export const formatLongDate = (dateKey: string, language: Language = SOURCE_LANGUAGE): string =>
  dateFormatterFor(language, "long").format(dateKeyToUtc(dateKey));

/** "29 set" in the current year, "29 set 2025" otherwise. */
export const formatShortDate = (
  dateKey: string,
  today: string,
  language: Language = SOURCE_LANGUAGE,
): string => {
  const isThisYear = dateKey.slice(0, 4) === today.slice(0, 4);
  const style = isThisYear ? "short" : "shortWithYear";

  return dateFormatterFor(language, style).format(dateKeyToUtc(dateKey));
};

const shortMonthFormatter = new Intl.DateTimeFormat("it-IT", { month: "short", timeZone: "UTC" });

const longMonthWithYearFormatter = new Intl.DateTimeFormat("it-IT", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// A `YYYY-MM` key is a calendar month: the first of the month, read and formatted in UTC.
const monthKeyToUtc = (monthKey: string): Date => dateKeyToUtc(`${monthKey}-01`);

/** "2026-06" → "giu". */
export const formatShortMonth = (monthKey: string): string =>
  shortMonthFormatter.format(monthKeyToUtc(monthKey)).replace(".", "");

/** "2026-06" → "giugno 2026". */
export const formatLongMonth = (monthKey: string): string =>
  longMonthWithYearFormatter.format(monthKeyToUtc(monthKey));

/**
 * Whether the Italian word for a number starts with a vowel: "uno", "otto", "undici",
 * "ottanta…", "ottocento…". Articles and prepositions elide before it ("l'8", "gli 11").
 */
export const isNumberSpokenWithVowel = (number: number): boolean => {
  const isEightyToEightyNine = number >= 80 && number <= 89;
  const isEightHundreds = number >= 800 && number <= 899;

  return number === 1 || number === 8 || number === 11 || isEightyToEightyNine || isEightHundreds;
};

type DatePreposition = "il" | "al" | "dal" | "del";

const ELIDED_PREPOSITIONS: Record<DatePreposition, string> = {
  il: "l'",
  al: "all'",
  dal: "dall'",
  del: "dell'",
};

type DateInSentenceOptions = {
  /** A date that starts with the day, such as `formatShortDate` ("all'8 nov"). */
  formatDate?: (dateKey: string) => string;
  language?: Language;
};

/**
 * The date as it sits in a sentence. Italian adds the article to the preposition: "al 2 novembre
 * 2026", "all'11 novembre 2026", "l'8 novembre 2026". English adds nothing: the translated
 * sentence carries its own preposition ("until {{date}}").
 */
export const withDatePreposition = (
  preposition: DatePreposition,
  dateKey: string,
  options: DateInSentenceOptions = {},
): string => {
  const language = options.language ?? SOURCE_LANGUAGE;
  const formatDate = options.formatDate ?? ((key: string) => formatLongDate(key, language));
  const date = formatDate(dateKey);

  if (language !== "it") {
    return date;
  }

  const day = Number(dateKey.slice(8, 10));

  if (isNumberSpokenWithVowel(day)) {
    return `${ELIDED_PREPOSITIONS[preposition]}${date}`;
  }

  return `${preposition} ${date}`;
};
