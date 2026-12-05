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
