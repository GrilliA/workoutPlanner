import { and, asc, eq } from "drizzle-orm";
import { db } from "../../../db";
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
export const unlinkCoachAthlete = async (coachId: number, athleteId: number) => {
  const isUnlinked = await db.transaction(async (tx) => {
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
  });

  if (!isUnlinked) {
    return null;
  }

  return { ok: true as const };
};
