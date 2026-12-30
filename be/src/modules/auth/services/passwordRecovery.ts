import { and, eq, gt, isNull } from "drizzle-orm";
import { authConfig } from "../../../config/auth";
import { db } from "../../../db";
import { passwordResetTokens, users } from "../../../db/schema";
import { errorResponse } from "../../../middleware/errorResponse";
import { generateOpaqueToken, hashOpaqueToken } from "../../../utils/accessToken";
import { sendMail, type OutboundMail } from "../../../utils/mail/mailer";
import { readSmtpConfig, type SmtpConfig } from "../../../utils/mail/smtp";
import { lockAccount, replacePassword } from "./accountPassword";
import type { ResetPasswordInput } from "./authValidation";
import { hashPassword } from "./password";
import { buildPasswordResetMail, buildResetLink } from "./passwordResetMail";

const REQUEST_COOLDOWN_MS = 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** Returns the new token, or null when the account does not exist or asked less than a minute ago. */
const createResetToken = (email: string): Promise<string | null> =>
  db.transaction(async (tx) => {
    // The row lock makes parallel requests for one account wait, so the cooldown sees every token.
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .for("no key update");

    if (!user) {
      return null;
    }

    const now = new Date();
    const cooldownStart = new Date(now.getTime() - REQUEST_COOLDOWN_MS);
    const [recentToken] = await tx
      .select({ id: passwordResetTokens.id })
      .from(passwordResetTokens)
      .where(
        and(eq(passwordResetTokens.userId, user.id), gt(passwordResetTokens.createdAt, cooldownStart)),
      )
      .limit(1);

    if (recentToken) {
      return null;
    }

    const token = generateOpaqueToken();
    await tx.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash: hashOpaqueToken(token),
      expiresAt: new Date(now.getTime() + authConfig.resetExpiresHours() * HOUR_MS),
      // Not the column default: the database clock uses its own time zone, the cooldown uses UTC.
      createdAt: now,
    });

    return token;
  });

const sendWithoutLeaking = async (config: SmtpConfig, mail: OutboundMail): Promise<void> => {
  try {
    await sendMail(config, mail);
  } catch (error) {
    // Only the code: the SMTP error text quotes the recipient's address.
    const code = (error as { code?: unknown } | null)?.code ?? "unknown error";
    console.error(`Password reset email failed: ${String(code)}`);
  }
};

/** Runs after the response has been sent, so it never throws: failures only reach the log. */
export const sendPasswordResetLink = async (email: string): Promise<void> => {
  const smtpConfig = readSmtpConfig(process.env);
  const linkBase = authConfig.resetLinkBase();

  if (!smtpConfig || !linkBase) {
    console.warn("Password reset requested; SMTP or RESET_LINK_BASE is not configured, so no email was sent.");
    return;
  }

  try {
    const token = await createResetToken(email);

    if (!token) {
      return;
    }

    const mail = buildPasswordResetMail(buildResetLink(linkBase, token), authConfig.resetExpiresHours());
    await sendWithoutLeaking(smtpConfig, { ...mail, to: email });
  } catch (error) {
    console.error("Password reset request failed", errorResponse(error).log);
  }
};

const isUsable = (tokenHash: string, now: Date) =>
  and(
    eq(passwordResetTokens.tokenHash, tokenHash),
    isNull(passwordResetTokens.usedAt),
    gt(passwordResetTokens.expiresAt, now),
  );

/** Returns false when the token is unknown, expired or already used. */
export const resetPassword = async ({ token, newPassword }: ResetPasswordInput): Promise<boolean> => {
  const tokenHash = hashOpaqueToken(token);
  // An invented token stops here, before the slow password hash. The update below decides who wins.
  const [candidate] = await db
    .select({ userId: passwordResetTokens.userId })
    .from(passwordResetTokens)
    .where(isUsable(tokenHash, new Date()));

  if (!candidate) {
    return false;
  }

  const passwordHash = await hashPassword(newPassword);

  return db.transaction(async (tx) => {
    // Lock the account before its tokens: two links of one account would otherwise deadlock.
    await lockAccount(tx, candidate.userId);

    const now = new Date();
    const [consumed] = await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(isUsable(tokenHash, now))
      .returning({ userId: passwordResetTokens.userId });

    if (!consumed) {
      return false;
    }

    await replacePassword(tx, consumed.userId, passwordHash);

    return true;
  });
};
