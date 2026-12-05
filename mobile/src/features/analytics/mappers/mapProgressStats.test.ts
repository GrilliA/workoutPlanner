import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AthleteAnalytics } from "../../../api";
import { mapProgressStats } from "./mapProgressStats";
import { formatPeriodBounds } from "@shared/analytics";
import { formatSignedPercent } from "./formatters";

const baseAnalytics = (): AthleteAnalytics => ({
  range: "4w",
  period: { from: "2026-07-24", to: "2026-08-20" },
  previousPeriod: { from: "2026-06-26", to: "2026-07-23" },
  sessionsCompleted: 6,
  volumeKg: 12000,
  previousVolumeKg: 10000,
  volumeChangePct: 20,
  streakDays: 3,
  prCount: 2,
  weeklySeries: [
    {
      weekStart: "2026-07-24",
      weekEnd: "2026-07-30",
      sessionCount: 2,
      volumeKg: 4000,
    },
    {
      weekStart: "2026-07-31",
      weekEnd: "2026-08-06",
      sessionCount: 0,
      volumeKg: 0,
    },
  ],
  exerciseProgressions: [],
  recentSessions: [],
});

describe("mapProgressStats", () => {
  it("builds the hero number and the record and streak tiles", () => {
    const view = mapProgressStats(baseAnalytics());
    assert.equal(view.hero.value, "6");
    assert.equal(view.hero.label, "allenamenti nelle ultime 4 settimane");
    assert.equal(
      view.hero.volumeLine,
      "12.0k\u00A0kg sollevati · +20% vs periodo precedente",
    );
    assert.deepEqual(
      view.tiles.map((tile) => [tile.id, tile.value]),
      [
        ["pr", "2"],
        ["streak", "3"],
      ],
    );
  });

  it("has no volume line and no data without sessions", () => {
    const view = mapProgressStats({
      ...baseAnalytics(),
      sessionsCompleted: 0,
      weeklySeries: [],
      volumeChangePct: null,
      prCount: 0,
      streakDays: 0,
    });
    assert.equal(view.hero.volumeLine, null);
    assert.equal(view.hasData, false);
    assert.equal(view.tiles[0]?.note, "Nessuno nel periodo");
  });

  it("uses the singular for one workout", () => {
    const view = mapProgressStats({ ...baseAnalytics(), sessionsCompleted: 1 });
    assert.equal(view.hero.label, "allenamento nelle ultime 4 settimane");
  });
});

describe("formatters", () => {
  it("formats signed volume trend copy", () => {
    assert.match(formatSignedPercent(12.5), /\+12,5%/);
    assert.equal(formatSignedPercent(null), "Dati insufficienti");
  });

  it("formats period bounds in Italian locale", () => {
    const label = formatPeriodBounds("2026-07-24", "2026-08-20");
    assert.match(label, /24/);
    assert.match(label, /20/);
  });
});
