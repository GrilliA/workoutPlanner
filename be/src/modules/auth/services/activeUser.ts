import { eq } from "drizzle-orm";
import type { Tx } from "../../../db";
import { users } from "../../../db/schema";
import { isDeletedAccountEmail } from "../../../utils/deletedAccount";

/**
 * For a write that adds data to a user: false when the account is deleted. It waits for a
 * deletion that is running, and a deletion that comes later waits for this transaction and
 * erases what it wrote. The foreign key alone lets the write through, because the row can stay.
 */
export const lockActiveUser = async (tx: Tx, userId: number): Promise<boolean> => {
  const [user] = await tx
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .for("key share");

  return user !== undefined && !isDeletedAccountEmail(user.email);
};
