import type { Tx } from "../../../db";

/**
 * Work another module does when a coach and an athlete are unlinked: it runs in the unlink
 * transaction, after the link row is locked and before it is deleted, in list order.
 */
export type UnlinkStep = (tx: Tx, coachId: number, athleteId: number) => Promise<void>;

let unlinkSteps: readonly UnlinkStep[] = [];

/** Called once by the composition root (routes/index.ts). */
export const setUnlinkSteps = (steps: readonly UnlinkStep[]) => {
  unlinkSteps = steps;
};

export const runUnlinkSteps = async (tx: Tx, coachId: number, athleteId: number) => {
  for (const step of unlinkSteps) {
    await step(tx, coachId, athleteId);
  }
};
