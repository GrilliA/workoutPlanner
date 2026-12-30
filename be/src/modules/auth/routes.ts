import { Router, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { users } from "../../db/schema";
import { authRateLimit } from "../../middleware/authRateLimit";
import { sessionRequestOriginAllowed } from "../../middleware/cors";
import { requireAuth } from "../../middleware/requireAuth";
import { signAccessToken, toAuthUser } from "../../utils/accessToken";
import { COMMON_ERRORS } from "../../utils/commonErrors";
import { isDeletedAccountEmail } from "../../utils/deletedAccount";
import { AUTH_ERRORS } from "./errors";
import { deleteAccount } from "./services/accountDeletion";
import { lockAccount, replacePassword } from "./services/accountPassword";
import { hashPassword, verifyPassword } from "./services/password";
import {
  validateLoginInput,
  validateRegisterInput,
  validateUpdateProfileInput,
  validateChangePasswordInput,
  validateDeleteAccountInput,
  validateForgotPasswordInput,
  validateResetPasswordInput,
} from "./services/authValidation";
import { resetPassword, sendPasswordResetLink } from "./services/passwordRecovery";
import {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  createRefreshSession,
  createSessionForPassword,
  findValidRefreshSession,
  revokeRefreshSession,
  rotateRefreshSession,
  setRefreshCookie,
  startAuthSession,
} from "./services/refreshToken";
import type { AuthenticatedRequest } from "../../types/auth";

export const authRouter = Router();

/** Mobile clients send `X-Client: mobile` — they cannot rely on httpOnly cookies. */
const isMobileClient = (req: Request): boolean =>
  req.header("X-Client")?.toLowerCase() === "mobile";

/** Blocks login CSRF and cross-site refresh/logout once the cookie is SameSite=None. */
const forbidUntrustedOrigin = (req: Request, res: Response): boolean => {
  if (sessionRequestOriginAllowed(req.headers.origin)) {
    return false;
  }

  res.status(403).json(COMMON_ERRORS.forbidden);
  return true;
};

const readRefreshToken = (req: Request): string | undefined => {
  const fromCookie = req.cookies[REFRESH_COOKIE_NAME] as string | undefined;

  if (fromCookie) {
    return fromCookie;
  }

  const fromBody = (req.body as { refreshToken?: unknown } | undefined)?.refreshToken;
  return typeof fromBody === "string" && fromBody.length > 0 ? fromBody : undefined;
};

authRouter.post("/register", authRateLimit, async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const parsed = validateRegisterInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const { email, password, name } = parsed.value;
  const passwordHash = await hashPassword(password);
  // The native app is the athlete entry point; the web app onboards coaches.
  const role = isMobileClient(req) ? "athlete" : "coach";

  const [created] = await db
    .insert(users)
    .values({ email, passwordHash, name, role })
    .onConflictDoNothing({ target: users.email })
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    });

  if (!created) {
    res.status(409).json(AUTH_ERRORS.emailTaken);
    return;
  }

  const user = toAuthUser(created);
  const refreshToken = await createRefreshSession(user.id);
  const tokens = startAuthSession(user, refreshToken, res, {
    includeRefreshInBody: isMobileClient(req),
  });

  res.status(201).json({ user, ...tokens });
});

authRouter.post("/login", authRateLimit, async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const parsed = validateLoginInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const { email, password } = parsed.value;

  const [userRow] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email));

  if (!userRow) {
    res.status(401).json(AUTH_ERRORS.invalidCredentials);
    return;
  }

  const passwordMatches = await verifyPassword(password, userRow.passwordHash);

  if (!passwordMatches) {
    res.status(401).json(AUTH_ERRORS.invalidCredentials);
    return;
  }

  const refreshToken = await createSessionForPassword(userRow.id, userRow.passwordHash);

  if (!refreshToken) {
    res.status(401).json(AUTH_ERRORS.invalidCredentials);
    return;
  }

  const user = toAuthUser(userRow);
  const tokens = startAuthSession(user, refreshToken, res, {
    includeRefreshInBody: isMobileClient(req),
  });

  res.json({ user, ...tokens });
});

authRouter.post("/refresh", async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const refreshToken = readRefreshToken(req);

  if (!refreshToken) {
    res.status(401).json(COMMON_ERRORS.unauthorized);
    return;
  }

  const session = await findValidRefreshSession(refreshToken);

  if (!session) {
    clearRefreshCookie(res);
    res.status(401).json(COMMON_ERRORS.unauthorized);
    return;
  }

  const [userRow] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, session.userId));

  // A login still running when the account was deleted can leave a token on the anonymous row.
  if (!userRow || isDeletedAccountEmail(userRow.email)) {
    await revokeRefreshSession(refreshToken);
    clearRefreshCookie(res);
    res.status(401).json(COMMON_ERRORS.unauthorized);
    return;
  }

  const user = toAuthUser(userRow);
  const accessToken = signAccessToken(user);
  const newRefreshToken = await rotateRefreshSession(refreshToken, user.id);

  if (!newRefreshToken) {
    res.status(401).json(COMMON_ERRORS.unauthorized);
    return;
  }

  setRefreshCookie(res, newRefreshToken);

  if (isMobileClient(req)) {
    res.json({ accessToken, refreshToken: newRefreshToken });
    return;
  }

  res.json({ accessToken });
});

authRouter.post("/logout", async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const refreshToken = readRefreshToken(req);

  if (refreshToken) {
    await revokeRefreshSession(refreshToken);
  }

  clearRefreshCookie(res);
  res.status(204).send();
});

authRouter.get("/me", requireAuth, (req, res) => {
  const { user } = req as AuthenticatedRequest;
  res.json({ user });
});

authRouter.patch("/me", requireAuth, async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const parsed = validateUpdateProfileInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const [updated] = await db
    .update(users)
    .set({
      name: parsed.value.name ?? null,
      updatedAt: new Date(),
    })
    // The email too: a request still running after the deletion must not name the anonymous row.
    .where(and(eq(users.id, user.id), eq(users.email, user.email)))
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
    });

  if (!updated) {
    res.status(401).json(COMMON_ERRORS.unauthorized);
    return;
  }

  res.json({ user: toAuthUser(updated) });
});

authRouter.patch("/password", requireAuth, async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const parsed = validateChangePasswordInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const [userRow] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));

  if (!userRow) {
    res.status(404).json(AUTH_ERRORS.userNotFound);
    return;
  }

  const passwordMatches = await verifyPassword(
    parsed.value.currentPassword,
    userRow.passwordHash,
  );

  if (!passwordMatches) {
    res.status(401).json(AUTH_ERRORS.currentPasswordWrong);
    return;
  }

  const passwordHash = await hashPassword(parsed.value.newPassword);

  const refreshToken = await db.transaction(async (tx) => {
    const currentPasswordHash = await lockAccount(tx, user.id);

    // Another change or a reset finished after the check above: that password is no longer the current one.
    if (currentPasswordHash !== userRow.passwordHash) {
      return null;
    }

    await replacePassword(tx, user.id, passwordHash);
    return createRefreshSession(user.id, tx);
  });

  if (!refreshToken) {
    res.status(401).json(AUTH_ERRORS.currentPasswordWrong);
    return;
  }

  setRefreshCookie(res, refreshToken);

  if (isMobileClient(req)) {
    res.status(200).json({ refreshToken });
    return;
  }

  res.status(204).send();
});

authRouter.delete("/account", requireAuth, authRateLimit, async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const { user } = req as AuthenticatedRequest;
  const parsed = validateDeleteAccountInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const result = await deleteAccount(user, parsed.value.password);

  if (!result.ok) {
    res.status(401).json(result.error);
    return;
  }

  clearRefreshCookie(res);
  res.status(204).send();
});

authRouter.post("/forgot-password", authRateLimit, (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const parsed = validateForgotPasswordInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  // Answer before the lookup: the response time must not tell whether the account exists.
  res.status(204).send();
  void sendPasswordResetLink(parsed.value);
});

authRouter.post("/reset-password", authRateLimit, async (req, res) => {
  if (forbidUntrustedOrigin(req, res)) {
    return;
  }

  const parsed = validateResetPasswordInput(req.body);

  if (!parsed.ok) {
    res.status(400).json(parsed.error);
    return;
  }

  const wasReset = await resetPassword(parsed.value);

  if (!wasReset) {
    res.status(400).json(AUTH_ERRORS.resetTokenInvalid);
    return;
  }

  res.status(204).send();
});
