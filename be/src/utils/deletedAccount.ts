/**
 * An athlete who deletes their account but has subscriptions keeps an anonymous `users` row,
 * so the coach's numbers stay. The placeholder has no "@": it cannot register or log in.
 */
const DELETED_EMAIL_PREFIX = "deleted:";

export const deletedAccountEmail = (userId: number): string => `${DELETED_EMAIL_PREFIX}${userId}`;

export const isDeletedAccountEmail = (email: string): boolean => email.startsWith(DELETED_EMAIL_PREFIX);

/** What the coach API sends as the email of a client: empty for a deleted account, never the placeholder. */
export const clientEmail = (email: string): string => (isDeletedAccountEmail(email) ? "" : email);
