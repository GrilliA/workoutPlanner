import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, type Tx } from "../../../db";
import { coachAthletes, coachInviteCodes, users } from "../../../db/schema";
import { unlinkCoachAthlete } from "./coachAthleteAccess";
import { COMMON_ERRORS, type ApiErrorBody } from "../../../utils/commonErrors";
import { lockActiveUser } from "../../auth";
import { COACHING_ERRORS } from "../errors";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export const generateInviteCode = (): string => {
  const bytes = randomBytes(CODE_LENGTH);
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return code;
};

const findInviteCodeOfCoach = async (coachId: number) => {
  const [existing] = await db
    .select()
    .from(coachInviteCodes)
    .where(eq(coachInviteCodes.coachId, coachId))
    .limit(1);

  return existing ?? null;
};

export const getOrCreateCoachInviteCode = async (coachId: number) => {
  const existing = await findInviteCodeOfCoach(coachId);

  if (existing) {
    return existing;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateInviteCode();
    try {
      // A request for the same coach may get here first: its code stays and this insert adds nothing.
      const [created] = await db
        .insert(coachInviteCodes)
        .values({ coachId, code })
        .onConflictDoNothing({ target: coachInviteCodes.coachId })
        .returning();
      if (created) {
        return created;
      }

      const storedMeanwhile = await findInviteCodeOfCoach(coachId);
      if (storedMeanwhile) {
        return storedMeanwhile;
      }
    } catch {
      // Any failure tries again: a collision with another coach's code needs a new one.
    }
  }

  throw new Error("Failed to generate invite code");
};

export const rotateCoachInviteCode = async (coachId: number) => {
  await getOrCreateCoachInviteCode(coachId);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateInviteCode();
    try {
      const [updated] = await db
        .update(coachInviteCodes)
        .set({ code, updatedAt: new Date() })
        .where(eq(coachInviteCodes.coachId, coachId))
        .returning();
      if (updated) {
        return updated;
      }
    } catch {
      // retry
    }
  }

  throw new Error("Failed to rotate invite code");
};

export const findCoachByInviteCode = async (rawCode: string) => {
  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) {
    return null;
  }

  const [row] = await db
    .select({
      coachId: coachInviteCodes.coachId,
      code: coachInviteCodes.code,
      email: users.email,
      name: users.name,
    })
    .from(coachInviteCodes)
    .innerJoin(users, eq(coachInviteCodes.coachId, users.id))
    .where(and(eq(coachInviteCodes.code, code), eq(users.role, "coach")))
    .limit(1);

  return row ?? null;
};

export const getAthleteCoach = async (athleteId: number) => {
  const [row] = await db
    .select({
      coachId: users.id,
      email: users.email,
      name: users.name,
      linkedAt: coachAthletes.createdAt,
    })
    .from(coachAthletes)
    .innerJoin(users, eq(coachAthletes.coachId, users.id))
    .where(eq(coachAthletes.athleteId, athleteId))
    .limit(1);

  return row ?? null;
};

export const linkAthleteToCoachByCode = async (
  athleteId: number,
  rawCode: string,
): Promise<
  | { ok: true; coach: NonNullable<Awaited<ReturnType<typeof getAthleteCoach>>> }
  | { ok: false; status: number; error: ApiErrorBody }
> => {
  const existing = await getAthleteCoach(athleteId);
  if (existing) {
    return { ok: false, status: 409, error: COACHING_ERRORS.alreadyLinked };
  }

  const invite = await findCoachByInviteCode(rawCode);
  if (!invite) {
    return { ok: false, status: 404, error: COACHING_ERRORS.invalidInviteCode };
  }

  let isLinked: boolean;

  try {
    isLinked = await db.transaction(async (tx) => {
      if (!(await lockActiveUser(tx, athleteId))) {
        return false;
      }

      await tx.insert(coachAthletes).values({ coachId: invite.coachId, athleteId });
      return true;
    });
  } catch {
    return { ok: false, status: 409, error: COACHING_ERRORS.alreadyLinked };
  }

  if (!isLinked) {
    return { ok: false, status: 401, error: COMMON_ERRORS.unauthorized };
  }

  const coach = await getAthleteCoach(athleteId);
  if (!coach) {
    return { ok: false, status: 500, error: COACHING_ERRORS.linkFailed };
  }

  return { ok: true, coach };
};

export const unlinkAthleteFromCoach = async (athleteId: number) => {
  const coach = await getAthleteCoach(athleteId);
  if (!coach) {
    return null;
  }
  return unlinkCoachAthlete(coach.coachId, athleteId);
};

/** Account deletion step. */
export const deleteInviteCodeOfCoach = async (tx: Tx, coachId: number): Promise<void> => {
  await tx.delete(coachInviteCodes).where(eq(coachInviteCodes.coachId, coachId));
};
