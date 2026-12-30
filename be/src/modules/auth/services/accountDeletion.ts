import { eq } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { isDeadlock } from "../../../db/errors";
import { passwordResetTokens, refreshTokens, users } from "../../../db/schema";
import type { AuthUser } from "../../../types/auth";
import { COMMON_ERRORS, type ApiErrorBody } from "../../../utils/commonErrors";
import { deletedAccountEmail } from "../../../utils/deletedAccount";
import { AUTH_ERRORS } from "../errors";
import { getAccountDeletionSteps } from "./accountDeletionSteps";
import { verifyPassword } from "./password";

const MAX_TRANSACTION_ATTEMPTS = 5;

// Not a bcrypt hash, so no password matches it.
const UNUSABLE_PASSWORD_HASH = "deleted";

type DeletionResult = { ok: true } | { ok: false; error: ApiErrorBody };

const ACCOUNT_GONE: DeletionResult = { ok: false, error: COMMON_ERRORS.unauthorized };
const WRONG_PASSWORD: DeletionResult = { ok: false, error: AUTH_ERRORS.currentPasswordWrong };

/** Thrown, not returned, so the unlinks already done in the transaction roll back. */
class AccountChangedError extends Error {}

const anonymizeUser = async (tx: Tx, userId: number) => {
  for (const eraseData of getAccountDeletionSteps().eraseUserData) {
    await eraseData(tx, userId);
  }

  await tx.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
  await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
  await tx
    .update(users)
    .set({
      name: null,
      email: deletedAccountEmail(userId),
      passwordHash: UNUSABLE_PASSWORD_HASH,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
};

/**
 * Lock order: links by id, then the user, as in every write that locks a link and then inserts
 * a row pointing at the user. Under the user lock no new row can point at them.
 */
const deleteInTransaction = async (tx: Tx, userId: number, verifiedPasswordHash: string) => {
  const steps = getAccountDeletionSteps();
  await steps.unlinkEveryone(tx, userId);

  const [user] = await tx
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .for("update");

  // Password changed, or account deleted by another request, since the password check.
  if (user?.passwordHash !== verifiedPasswordHash) {
    throw new AccountChangedError();
  }

  // Linked between the two locks. Locking that link now would invert the order: start again.
  if (await steps.hasLink(tx, userId)) {
    throw new AccountChangedError();
  }

  if (await steps.mustKeepRow(tx, userId)) {
    await anonymizeUser(tx, userId);
    return;
  }

  await tx.delete(users).where(eq(users.id, userId));
};

const checkPassword = async (user: AuthUser, password: string) => {
  const [row] = await db
    .select({ email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));

  if (!row || row.email !== user.email) {
    return ACCOUNT_GONE;
  }

  if (!(await verifyPassword(password, row.passwordHash))) {
    return WRONG_PASSWORD;
  }

  return { ok: true as const, passwordHash: row.passwordHash };
};

/**
 * Deletes the account for good, in one transaction. The transaction starts again, password
 * check included, when the account changed meanwhile or Postgres broke a deadlock with
 * another request (a coach and an ex client who delete their accounts together).
 */
export const deleteAccount = async (user: AuthUser, password: string): Promise<DeletionResult> => {
  for (let attempt = 1; ; attempt += 1) {
    const checked = await checkPassword(user, password);

    if (!checked.ok) {
      return checked;
    }

    try {
      await db.transaction((tx) => deleteInTransaction(tx, user.id, checked.passwordHash));
      return { ok: true };
    } catch (error) {
      const canRetry = error instanceof AccountChangedError || isDeadlock(error);

      if (!canRetry || attempt === MAX_TRANSACTION_ATTEMPTS) {
        throw error;
      }
    }
  }
};
