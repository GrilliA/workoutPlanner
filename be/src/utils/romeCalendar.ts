// Calendar dates in Europe/Rome as YYYY-MM-DD strings, used by every module.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const isValidIsoDate = (value: string): boolean => {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

/** Calendar date in Europe/Rome as YYYY-MM-DD. */
export const todayInRome = (now = new Date()): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
};

/** Previous calendar day for a YYYY-MM-DD date. */
export const dayBefore = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() - 1);

  const prevYear = String(date.getUTCFullYear());
  const prevMonth = String(date.getUTCMonth() + 1).padStart(2, "0");
  const prevDay = String(date.getUTCDate()).padStart(2, "0");

  return `${prevYear}-${prevMonth}-${prevDay}`;
};

// One shared instance: `toLocaleDateString` is tens of times slower on each call, and the
// personal records call this once per record over a whole history.
const ROME_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" });

export const toRomeDateKey = (date: Date): string => ROME_DATE_FORMATTER.format(date);

export const addRomeDays = (dateKey: string, days: number): string => {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  utcDate.setUTCDate(utcDate.getUTCDate() + days);

  return utcDate.toISOString().slice(0, 10);
};

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const isWeekday = (value: number): value is Weekday =>
  Number.isInteger(value) && value >= 0 && value <= 6;

/** 0 = Monday … 6 = Sunday */
export const getRomeWeekday = (date: Date): Weekday => {
  const weekdayLabel = date.toLocaleDateString("en-US", {
    timeZone: "Europe/Rome",
    weekday: "short",
  });

  const map: Record<string, Weekday> = {
    Mon: 0,
    Tue: 1,
    Wed: 2,
    Thu: 3,
    Fri: 4,
    Sat: 5,
    Sun: 6,
  };

  const weekday = map[weekdayLabel];

  if (weekday === undefined) {
    throw new Error(`Unable to resolve weekday for ${weekdayLabel}`);
  }

  return weekday;
};

export const parseScheduledDate = (value: unknown): string | null => {
  if (typeof value !== "string" || !isValidIsoDate(value)) {
    return null;
  }

  return value;
};

export const addDaysToDateKey = (dateKey: string, days: number): string =>
  new Date(new Date(`${dateKey}T12:00:00Z`).getTime() + days * 86400000)
    .toISOString()
    .slice(0, 10);
