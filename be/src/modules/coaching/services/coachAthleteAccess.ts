import { and, asc, eq, or } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { coachAthletes, users } from "../../../db/schema";
import { runUnlinkSteps } from "./unlinkSteps";

export const findCoachAthleteLink = async (coachId: number, athleteId: number) => {
  const [link] = await db
    .select({
      id: coachAthletes.id,
      coachId: coachAthletes.coachId,
      athleteId: coachAthletes.athleteId,
    })
    .from(coachAthletes)
    .where(
      and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)),
    );

  return link ?? null;
};

/**
 * For a write on a client: the link, locked until the end of the transaction, so an unlink or
 * an account deletion waits. False when the athlete is no longer a client.
 */
export const lockCoachAthleteLink = async (
  tx: Tx,
  coachId: number,
  athleteId: number,
): Promise<boolean> => {
  const links = await tx
    .select({ id: coachAthletes.id })
    .from(coachAthletes)
    .where(and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)))
    .for("share");

  return links.length > 0;
};

export const listCoachAthletes = async (coachId: number) =>
  db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      createdAt: users.createdAt,
      linkedAt: coachAthletes.createdAt,
    })
    .from(coachAthletes)
    .innerJoin(users, eq(coachAthletes.athleteId, users.id))
    .where(eq(coachAthletes.coachId, coachId))
    .orderBy(asc(users.name), asc(users.email));

export const getCoachAthlete = async (coachId: number, athleteId: number) => {
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      createdAt: users.createdAt,
      linkedAt: coachAthletes.createdAt,
    })
    .from(coachAthletes)
    .innerJoin(users, eq(coachAthletes.athleteId, users.id))
    .where(
      and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)),
    );

  return row ?? null;
};

/**
 * Locks the link before the subscription, in the same order as the subscription writes:
 * a write already holding the link finishes first and its subscription gets ended here,
 * a write that comes later finds no link. The other modules' work runs in the same
 * transaction, between the lock and the delete (see unlinkSteps.ts).
 */
const unlinkInTransaction = async (tx: Tx, coachId: number, athleteId: number): Promise<boolean> => {
  const [link] = await tx
    .select({ id: coachAthletes.id })
    .from(coachAthletes)
    .where(and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)))
    .for("update");

  if (!link) {
    return false;
  }

  await runUnlinkSteps(tx, coachId, athleteId);

  await tx
    .delete(coachAthletes)
    .where(
      and(eq(coachAthletes.coachId, coachId), eq(coachAthletes.athleteId, athleteId)),
    );

  return true;
};

const isLinkOfUser = (userId: number) =>
  or(eq(coachAthletes.coachId, userId), eq(coachAthletes.athleteId, userId));

/** Account deletion step: a normal unlink for every link of the user, all locked first in id order. */
export const unlinkEveryoneOfUser = async (tx: Tx, userId: number): Promise<void> => {
  const links = await tx
    .select({ coachId: coachAthletes.coachId, athleteId: coachAthletes.athleteId })
    .from(coachAthletes)
    .where(isLinkOfUser(userId))
    .orderBy(asc(coachAthletes.id))
    .for("update");

  for (const link of links) {
    await unlinkInTransaction(tx, link.coachId, link.athleteId);
  }
};

export const hasCoachAthleteLink = async (tx: Tx, userId: number): Promise<boolean> => {
  const links = await tx
    .select({ id: coachAthletes.id })
    .from(coachAthletes)
    .where(isLinkOfUser(userId))
    .limit(1);

  return links.length > 0;
};

export const unlinkCoachAthlete = async (coachId: number, athleteId: number) => {
  const isUnlinked = await db.transaction((tx) => unlinkInTransaction(tx, coachId, athleteId));

  if (!isUnlinked) {
    return null;
  }

  return { ok: true as const };
};
