import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addRomeDays, getRomeWeekday, parseScheduledDate, toRomeDateKey } from "./romeCalendar";

describe("parseScheduledDate", () => {
  it("accepts YYYY-MM-DD strings", () => {
    assert.equal(parseScheduledDate("2026-07-15"), "2026-07-15");
  });

  it("rejects invalid values", () => {
    assert.equal(parseScheduledDate("15-07-2026"), null);
    assert.equal(parseScheduledDate(null), null);
  });

  it("rejects dates that are not on the calendar", () => {
    assert.equal(parseScheduledDate("2026-13-45"), null);
    assert.equal(parseScheduledDate("2026-02-30"), null);
    assert.equal(parseScheduledDate("2026-02-29"), null);
    assert.equal(parseScheduledDate("2026-04-31"), null);
  });

  it("rejects the years 0000 to 0099", () => {
    assert.equal(parseScheduledDate("0000-01-01"), null);
    assert.equal(parseScheduledDate("0099-01-01"), null);
    assert.equal(parseScheduledDate("0100-01-01"), "0100-01-01");
  });

  it("accepts a leap day", () => {
    assert.equal(parseScheduledDate("2028-02-29"), "2028-02-29");
  });
});

describe("getRomeWeekday", () => {
  it("maps Rome weekdays with Monday as zero", () => {
    assert.equal(getRomeWeekday(new Date("2026-07-13T12:00:00Z")), 0);
    assert.equal(getRomeWeekday(new Date("2026-07-19T12:00:00Z")), 6);
  });
});

describe("toRomeDateKey", () => {
  it("formats dates in the Europe/Rome calendar", () => {
    assert.equal(toRomeDateKey(new Date("2026-07-14T22:30:00Z")), "2026-07-15");
  });
});

describe("addRomeDays", () => {
  it("adds days across month and year boundaries", () => {
    assert.equal(addRomeDays("2026-01-31", 1), "2026-02-01");
    assert.equal(addRomeDays("2025-12-31", 1), "2026-01-01");
    assert.equal(addRomeDays("2026-07-13", 7), "2026-07-20");
  });

  it("crosses Europe/Rome DST boundaries without drifting", () => {
    assert.equal(addRomeDays("2026-03-29", 1), "2026-03-30");
    assert.equal(addRomeDays("2026-10-25", 1), "2026-10-26");
  });
});
