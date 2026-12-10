import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatDuration,
  formatEveryPeriod,
  formatRenewalKind,
  formatRenewalSchedule,
} from "./billingPeriod.ts";
import { createTestT } from "../i18n/createTestT.ts";
import { subscriptionsLocales } from "@features/subscriptions/mappers";

const t = createTestT("subscriptions", subscriptionsLocales);
const englishT = createTestT("subscriptions", subscriptionsLocales, "en");

describe("formatDuration", () => {
  it("uses singular and plural for months and weeks", () => {
    assert.equal(formatDuration({ periodUnit: "month", periodCount: 1 }, t), "1 mese");
    assert.equal(formatDuration({ periodUnit: "month", periodCount: 3 }, t), "3 mesi");
    assert.equal(formatDuration({ periodUnit: "week", periodCount: 1 }, t), "1 settimana");
    assert.equal(formatDuration({ periodUnit: "week", periodCount: 12 }, t), "12 settimane");
  });
});

describe("formatEveryPeriod", () => {
  it("drops the count of a single period", () => {
    assert.equal(formatEveryPeriod({ periodUnit: "month", periodCount: 1 }, t), "ogni mese");
    assert.equal(formatEveryPeriod({ periodUnit: "week", periodCount: 1 }, t), "ogni settimana");
  });

  it("keeps the count otherwise", () => {
    assert.equal(formatEveryPeriod({ periodUnit: "month", periodCount: 3 }, t), "ogni 3 mesi");
    assert.equal(formatEveryPeriod({ periodUnit: "week", periodCount: 12 }, t), "ogni 12 settimane");
  });
});

describe("formatRenewalKind", () => {
  it("names recurring and one-off offers", () => {
    assert.equal(formatRenewalKind(true, t), "Ricorrente");
    assert.equal(formatRenewalKind(false, t), "Una tantum");
  });
});

describe("formatRenewalSchedule", () => {
  it("says how often a recurring subscription renews", () => {
    assert.equal(
      formatRenewalSchedule({ periodUnit: "month", periodCount: 1, isRecurring: true }, t),
      "Ogni mese",
    );
    assert.equal(
      formatRenewalSchedule({ periodUnit: "month", periodCount: 3, isRecurring: true }, t),
      "Ogni 3 mesi",
    );
  });

  it("says one-off for a subscription that does not renew", () => {
    assert.equal(
      formatRenewalSchedule({ periodUnit: "week", periodCount: 12, isRecurring: false }, t),
      "Una tantum",
    );
  });
});

describe("billing period in English", () => {
  it("translates units, plurals and the renewal", () => {
    assert.equal(formatDuration({ periodUnit: "week", periodCount: 12 }, englishT), "12 weeks");
    assert.equal(formatEveryPeriod({ periodUnit: "month", periodCount: 3 }, englishT), "every 3 months");
    assert.equal(formatRenewalKind(false, englishT), "One-off");
  });
});
