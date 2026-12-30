import { deleteAccount, getMe } from "@api";

export type DeletionOutcome =
  | { isDeleted: true }
  | { isDeleted: false; signedInEmail: string };

type ShownAccount = {
  shownEmail: string;
  password: string;
};

/**
 * Deletes the account on screen, and only that one. Tabs share the refresh cookie, so after a
 * sign-in in another tab this one can get that account's token: `getMe` renews an expired token
 * and tells whose it is before anything is deleted.
 */
export async function deleteShownAccount({
  shownEmail,
  password,
}: ShownAccount): Promise<DeletionOutcome> {
  const { user } = await getMe();

  if (user.email !== shownEmail) {
    return { isDeleted: false, signedInEmail: user.email };
  }

  await deleteAccount({ password });
  return { isDeleted: true };
}
