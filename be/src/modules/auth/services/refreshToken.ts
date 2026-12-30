import { and, eq, gt, isNull } from "drizzle-orm";
import type { Response } from "express";
import { db, type Tx } from "../../../db";
import { refreshTokens } from "../../../db/schema";
import { authConfig } from "../../../config/auth";
import { generateOpaqueToken, hashOpaqueToken, signAccessToken } from "../../../utils/accessToken";
import { lockAccount } from "./accountPassword";
import { refreshCookieSettings } from "./refreshCookie";
import type { AuthUser } from "../../../types/auth";

export const REFRESH_COOKIE_NAME = "refresh_token";

const refreshCookieMaxAgeMs = (): number =>
  authConfig.refreshExpiresDays() * 24 * 60 * 60 * 1000;

const refreshExpiresAt = (): Date =>
  new Date(Date.now() + refreshCookieMaxAgeMs());

export const setRefreshCookie = (res: Response, token: string): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieSettings(),
    maxAge: refreshCookieMaxAgeMs(),
  });
};

export const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieSettings());
};

export const createRefreshSession = async (
  userId: number,
  database: Tx | typeof db = db,
): Promise<string> => {
  const token = generateOpaqueToken();
  const tokenHash = hashOpaqueToken(token);

  await database.insert(refreshTokens).values({
    userId,
    tokenHash,
    expiresAt: refreshExpiresAt(),
  });

  return token;
};

/**
 * Opens a session only if the password checked by the caller is still the current one.
 * Checking a password takes long enough for a reset to finish meanwhile.
 */
export const createSessionForPassword = (
  userId: number,
  checkedPasswordHash: string,
): Promise<string | null> =>
  db.transaction(async (tx) => {
    const currentPasswordHash = await lockAccount(tx, userId);

    if (currentPasswordHash !== checkedPasswordHash) {
      return null;
    }

    return createRefreshSession(userId, tx);
  });

export const findValidRefreshSession = async (
  token: string,
): Promise<{ id: number; userId: number } | null> => {
  const tokenHash = hashOpaqueToken(token);
  const now = new Date();

  const [session] = await db
    .select({ id: refreshTokens.id, userId: refreshTokens.userId })
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, now),
      ),
    );

  return session ?? null;
};

export const revokeRefreshSession = async (token: string): Promise<void> => {
  const tokenHash = hashOpaqueToken(token);

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(eq(refreshTokens.tokenHash, tokenHash));
};

export const rotateRefreshSession = async (
  oldToken: string,
  userId: number,
): Promise<string | null> => {
  const oldTokenHash = hashOpaqueToken(oldToken);

  return db.transaction(async (tx) => {
    // A password reset that overlaps must see the new session, or have already revoked the old one.
    await lockAccount(tx, userId);

    const now = new Date();
    const [revoked] = await tx
      .update(refreshTokens)
      .set({ revokedAt: now })
      .where(
        and(
          eq(refreshTokens.tokenHash, oldTokenHash),
          eq(refreshTokens.userId, userId),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now),
        ),
      )
      .returning({ id: refreshTokens.id });

    if (!revoked) {
      return null;
    }

    return createRefreshSession(userId, tx);
  });
};

export type AuthSessionTokens = {
  accessToken: string;
  /** Present when the client asked for a body refresh token (mobile). */
  refreshToken?: string;
};

export const startAuthSession = (
  user: AuthUser,
  refreshToken: string,
  res: Response,
  options?: { includeRefreshInBody?: boolean },
): AuthSessionTokens => {
  const accessToken = signAccessToken(user);
  // Web keeps using the httpOnly cookie; mobile also receives the opaque token in JSON.
  setRefreshCookie(res, refreshToken);

  if (options?.includeRefreshInBody) {
    return { accessToken, refreshToken };
  }

  return { accessToken };
};
