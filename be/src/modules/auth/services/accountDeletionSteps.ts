import type { Tx } from "../../../db";

/**
 * What the other modules do on their own tables when an account is deleted, all in the
 * deletion transaction.
 */
export type AccountDeletionSteps = {
  /** Locks every coach link of the user, in id order, and unlinks as usual. */
  unlinkEveryone: (tx: Tx, userId: number) => Promise<void>;
  hasLink: (tx: Tx, userId: number) => Promise<boolean>;
  /** The user's row must stay, anonymous, because a coach's records point at it. */
  mustKeepRow: (tx: Tx, userId: number) => Promise<boolean>;
  /** Deletes what the user owns, as an athlete and as a coach, when the row stays. In list order. */
  eraseUserData: readonly ((tx: Tx, userId: number) => Promise<void>)[];
};

let registeredSteps: AccountDeletionSteps | null = null;

/** Called once by the composition root (routes/index.ts). */
export const setAccountDeletionSteps = (steps: AccountDeletionSteps) => {
  registeredSteps = steps;
};

/** Without the steps a deletion would skip the unlink and lose the coach's payments: refuse it. */
export const getAccountDeletionSteps = (): AccountDeletionSteps => {
  if (registeredSteps === null) {
    throw new Error("Account deletion steps are not registered");
  }

  return registeredSteps;
};
