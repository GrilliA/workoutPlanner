import { MAX_SETS_PER_EXERCISE } from "../../api/schemas/exercise";
import { formatDecimal } from "../../utils/decimalInput";
import {
  copyPrescription,
  newPrescription,
  type DraftPrescription,
} from "./prescriptionDraft";

/** Pure edits of the prescribed sets of one exercise, and how they read. */

export const REST_STEP_SEC = 15;
export const LOAD_STEP = 2.5;
const MAX_REPS = 100;
const MAX_REST_SEC = 900;
const MAX_LOAD_KG = 1000;
const MAX_LOAD_PERCENT = 100;

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

/** Everything the athlete reads of a set: equal keys mean equal sets. */
const prescriptionKey = (item: DraftPrescription): string =>
  [item.reps, item.repsMax, formatLoad(item), item.restSec, item.rir].join("|");

export function hasEqualSets(prescriptions: readonly DraftPrescription[]): boolean {
  const distinctSets = new Set(prescriptions.map(prescriptionKey));
  return distinctSets.size <= 1;
}

export type SetCountChange = {
  prescriptions: DraftPrescription[];
  /** Sets taken off, to give back if the number grows again. */
  removed: DraftPrescription[];
};

/**
 * Takes sets off the end, or gives back the removed ones and then copies the
 * last. Typing "12" passes through "1": the sets in between must come back.
 */
export function withSetCount(
  prescriptions: readonly DraftPrescription[],
  removed: readonly DraftPrescription[],
  setCount: number,
): SetCountChange {
  const targetCount = clamp(Math.trunc(setCount), 1, MAX_SETS_PER_EXERCISE);
  const known = [...prescriptions, ...removed];
  const kept = known.slice(0, targetCount);
  const template = kept.at(-1) ?? newPrescription();
  const added = Array.from({ length: targetCount - kept.length }, () =>
    copyPrescription(template),
  );
  return { prescriptions: [...kept, ...added], removed: known.slice(targetCount) };
}

/** A range keeps its width: 8–12 with 9 reps is 9–13. */
export function withReps(item: DraftPrescription, reps: number): DraftPrescription {
  const nextReps = clamp(Math.trunc(reps), 1, MAX_REPS);
  const rangeWidth = item.repsMax === null ? 0 : item.repsMax - Number(item.reps);
  return {
    ...item,
    reps: String(nextReps),
    repsMax: rangeWidth > 0 ? nextReps + rangeWidth : null,
  };
}

/**
 * No load, or zero, means the athlete picks it in the gym. The unit stays: a
 * field emptied to type 75 in place of 80% is still a percentage.
 */
export function withLoad(item: DraftPrescription, load: number | null): DraftPrescription {
  if (load === null || load <= 0) {
    return { ...item, loadValue: null };
  }

  const loadUnit = item.loadUnit ?? "kg";
  const maximum = loadUnit === "kg" ? MAX_LOAD_KG : MAX_LOAD_PERCENT;
  return { ...item, loadValue: Math.min(maximum, load), loadUnit };
}

export function withRest(item: DraftPrescription, restSec: number): DraftPrescription {
  return { ...item, restSec: clamp(Math.trunc(restSec), 0, MAX_REST_SEC) };
}

/** The first set decides: used when the athlete turns "Serie diverse" off. */
export function withEqualSets(
  prescriptions: readonly DraftPrescription[],
): DraftPrescription[] {
  const [firstSet] = prescriptions;
  if (!firstSet) {
    return [];
  }
  return prescriptions.map((item) => ({ ...firstSet, key: item.key }));
}

export function formatReps(item: DraftPrescription): string {
  const reps = item.reps.trim();
  if (reps === "") {
    return "–";
  }
  return item.repsMax === null ? reps : `${reps}–${item.repsMax}`;
}

export function formatLoad(item: DraftPrescription): string | null {
  if (item.loadValue === null) {
    return null;
  }
  const unit = item.loadUnit === "percent_1rm" ? "% 1RM" : " kg";
  return `${formatDecimal(item.loadValue)}${unit}`;
}

/** "4 × 8 · 80 kg · 120 s", or "3 serie: 10, 8, 6" when they differ. */
export function describePrescriptions(prescriptions: readonly DraftPrescription[]): string {
  const [firstSet] = prescriptions;
  if (!firstSet) {
    return "Senza serie";
  }

  if (!hasEqualSets(prescriptions)) {
    const repsOfEachSet = prescriptions.map(formatReps).join(", ");
    return `${prescriptions.length} serie: ${repsOfEachSet}`;
  }

  const rir = firstSet.rir === null ? null : `RIR ${firstSet.rir}`;
  const parts = [
    `${prescriptions.length} × ${formatReps(firstSet)}`,
    formatLoad(firstSet),
    `${firstSet.restSec} s`,
    rir,
  ];
  return parts.filter((part) => part !== null).join(" · ");
}
