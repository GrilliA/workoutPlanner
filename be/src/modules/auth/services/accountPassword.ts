import { and, eq, isNull } from "drizzle-orm";
import type { Tx } from "../../../db";
import { passwordResetTokens, refreshTokens, users } from "../../../db/schema";

/**
 * Locks the account until the transaction ends and returns its current password hash.
 * Take this lock before touching the account's sessions or reset tokens: password changes, logins and
 * refreshes then run one after the other, and the same order everywhere avoids deadlocks.
 */
export const lockAccount = async (tx: Tx, userId: number): Promise<string | null> => {
  const [account] = await tx
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .for("no key update");

  return account?.passwordHash ?? null;
};

/** Sets the password, closes every session and uses up the pending reset links. */
export const replacePassword = async (tx: Tx, userId: number, passwordHash: string): Promise<void> => {
  const now = new Date();

  // The account first: this update takes the same lock as `lockAccount`.
  await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, userId));
  await tx
    .update(passwordResetTokens)
    .set({ usedAt: now })
    .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  await tx
    .update(refreshTokens)
    .set({ revokedAt: now })
    .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
};
