import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildWeeklyChart } from "./weeklyChart";

const twoWeeks = [
  { weekStart: "2026-07-24", sessionCount: 3, volumeKg: 4500 },
  { weekStart: "2026-07-31", sessionCount: 2, volumeKg: 3000 },
];

describe("buildWeeklyChart", () => {
  it("builds accessible bars and the summaries", () => {
    const chart = buildWeeklyChart("4w", twoWeeks);

    assert.equal(chart.bars.length, 2);
    assert.equal(chart.bars[0]?.sessionValue, 3);
    assert.equal(chart.bars[0]?.label, "24/7");
    assert.equal(chart.hasVolume, true);
    assert.match(chart.summary, /5 sessioni in 2 settimane attive su 2/);
    assert.match(chart.volumeSummary, /7,5 t/);
  });

  it("marks the last week as the current one", () => {
    const chart = buildWeeklyChart("4w", twoWeeks);

    assert.deepEqual(
      chart.bars.map((bar) => bar.isCurrent),
      [false, true],
    );
  });

  it("says when no session was logged", () => {
    const chart = buildWeeklyChart("4w", [{ weekStart: "2026-07-24", sessionCount: 0, volumeKg: 0 }]);

    assert.equal(chart.summary, "Nessuna sessione registrata nel periodo selezionato.");
    assert.equal(chart.hasVolume, false);
    assert.equal(chart.maxSessionValue, 1);
  });

  it("scrolls 52-week charts and keeps sparse labels with both ends", () => {
    const weeklySeries = Array.from({ length: 52 }, (_, index) => ({
      weekStart: `2025-${String((index % 12) + 1).padStart(2, "0")}-01`,
      sessionCount: index % 5,
      volumeKg: 1000,
    }));
    const chart = buildWeeklyChart("52w", weeklySeries);

    assert.equal(chart.scrollable, true);
    assert.equal(chart.bars.filter((bar) => bar.showLabel).length < 52, true);
    assert.equal(chart.bars[0]?.showLabel, true);
    assert.equal(chart.bars.at(-1)?.showLabel, true);
  });
});
