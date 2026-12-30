import "dotenv/config";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it, type TestContext } from "node:test";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Tx } from "../db";
import { coachAthletes, passwordResetTokens, refreshTokens, users } from "../db/schema";
import { startSmtpInbox, type SmtpInbox } from "./smtpInbox";

const OLD_PASSWORD = "old-password";
const NEW_PASSWORD = "new-password";
const RESET_LINK_BASE = "https://coach.example.com/app/reset-password";
const SECOND_MS = 1000;
const INVALID_TOKEN_BODY = {
  error: "Reset link is invalid or expired",
  code: "auth.resetTokenInvalid",
};

type ApiResponse = { status: number; body: unknown; setCookie: string | null };

const requireScratchDatabase = (): void => {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const databaseName = databaseUrl ? new URL(databaseUrl).pathname.replace(/^\//, "") : "";

  if (!databaseName || databaseName === "workout_planner") {
    throw new Error("Point DATABASE_URL at a scratch database for the e2e smoke.");
  }
};

const parseBody = (text: string): unknown => {
  if (text === "") {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const waitFor = async (description: string, isReady: () => boolean | Promise<boolean>): Promise<void> => {
  const deadline = Date.now() + 5 * SECOND_MS;

  while (!(await isReady())) {
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for ${description}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("password recovery", { concurrency: false }, () => {
  let server: Server | undefined;
  let inbox: SmtpInbox;
  let database: typeof import("../db");
  let baseUrl = "";
  let requestCount = 0;
  let accountCount = 0;
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  /** A new client address on every call, unless the test is about the rate limit. */
  const nextClientIp = (): string => {
    requestCount += 1;
    return `10.0.${Math.floor(requestCount / 250)}.${(requestCount % 250) + 1}`;
  };

  const post = async (
    path: string,
    body?: unknown,
    options: { clientIp?: string; origin?: string } = {},
  ): Promise<ApiResponse> => {
    const headers = new Headers({
      "X-Client": "mobile",
      "X-Forwarded-For": options.clientIp ?? nextClientIp(),
    });
    if (options.origin) {
      headers.set("Origin", options.origin);
    }
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${baseUrl}/api/auth${path}`, {
      method: "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();

    return {
      status: response.status,
      body: parseBody(text),
      setCookie: response.headers.get("set-cookie"),
    };
  };

  const registerAccount = async () => {
    accountCount += 1;
    const email = `recovery-${accountCount}-${suffix}@example.com`;
    const registered = await post("/register", { email, password: OLD_PASSWORD });
    assert.equal(registered.status, 201);
    const { user, refreshToken } = registered.body as { user: { id: number }; refreshToken: string };

    return { email, userId: user.id, refreshToken };
  };

  const latestTokenFor = (email: string): string => {
    const mails = inbox.mailsTo(email);
    const mail = mails[mails.length - 1];
    assert.ok(mail, `no email for ${email}`);
    const token = /[?&]token=([\w-]+)/.exec(mail.content)?.[1];
    assert.ok(token, "the email has no reset link");

    return token;
  };

  /** Asks for a reset and returns the token of the email that arrives. */
  const requestToken = async (email: string): Promise<string> => {
    const mailsBefore = inbox.mailsTo(email).length;
    assert.equal((await post("/forgot-password", { email })).status, 204);
    await waitFor("the reset email", () => inbox.mailsTo(email).length > mailsBefore);

    return latestTokenFor(email);
  };

  const tokensOf = (userId: number) =>
    database.db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));

  const endCooldown = (userId: number) =>
    database.db
      .update(passwordResetTokens)
      .set({ createdAt: new Date(Date.now() - 61 * SECOND_MS) })
      .where(eq(passwordResetTokens.userId, userId));

  const login = (email: string, password: string) => post("/login", { email, password });

  const authorizedRequest = (method: string, path: string, accessToken: string, body: unknown) =>
    fetch(`${baseUrl}/api${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  const accessTokenOf = async (email: string, password: string): Promise<string> => {
    const { accessToken } = (await login(email, password)).body as { accessToken: string };
    return accessToken;
  };

  const activeSessionsOf = (userId: number) =>
    database.db
      .select({ id: refreshTokens.id })
      .from(refreshTokens)
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));

  /**
   * A password reset that commits while `startRequest` is under way. The test holds the account's row;
   * the request must stop on that lock, and only then does the reset write and commit.
   */
  const resetPasswordDuring = async <Result>(
    userId: number,
    startRequest: () => Promise<Result>,
  ): Promise<{ result: Result; waitedForReset: boolean }> => {
    const { hashPassword } = await import("../modules/auth");
    const passwordHash = await hashPassword(NEW_PASSWORD);
    const progress = { isFinished: false, waitedForReset: false };

    const isWaitingFor = async (tx: Tx): Promise<boolean> => {
      const waiting = await tx.execute(
        sql`select 1 from pg_locks where not granted and pg_backend_pid() = any(pg_blocking_pids(pid))`,
      );
      return waiting.rows.length > 0;
    };

    const request = await database.db.transaction(async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");
      const pending = startRequest().finally(() => {
        progress.isFinished = true;
      });
      await waitFor("the request to wait for the account or finish", async () => {
        progress.waitedForReset = await isWaitingFor(tx);
        return progress.waitedForReset || progress.isFinished;
      });
      await tx.update(users).set({ passwordHash }).where(eq(users.id, userId));
      await tx.update(refreshTokens).set({ revokedAt: new Date() }).where(eq(refreshTokens.userId, userId));
      // Wrapped, or the transaction would wait for the request before it commits.
      return { pending };
    });

    return { result: await request.pending, waitedForReset: progress.waitedForReset };
  };

  /** Collects what the API logs, so a test can look for private data in it. */
  const captureLogs = (context: TestContext): string[] => {
    const lines: string[] = [];
    const collect = (...values: unknown[]): void => {
      lines.push(values.map((value) => (typeof value === "string" ? value : JSON.stringify(value))).join(" "));
    };
    context.mock.method(console, "warn", collect);
    context.mock.method(console, "error", collect);

    return lines;
  };

  before(async () => {
    requireScratchDatabase();
    inbox = await startSmtpInbox();
    process.env.SMTP_HOST = "127.0.0.1";
    process.env.SMTP_PORT = String(inbox.port);
    process.env.SMTP_USER = "";
    process.env.SMTP_FROM = "Traccia <traccia@example.com>";
    process.env.RESET_LINK_BASE = RESET_LINK_BASE;
    process.env.RESET_TOKEN_EXPIRES_HOURS = "1";

    const [{ app }, db] = await Promise.all([import("../app"), import("../db")]);
    database = db;
    server = app.listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    if (server) {
      const httpServer = server;
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
        httpServer.closeAllConnections();
      });
    }
    await inbox?.close();
    await database?.closeDb();
  });

  it("C1 C5: the emailed link sets the new password and closes the old sessions", async () => {
    const account = await registerAccount();
    const token = await requestToken(account.email);

    const [mail] = inbox.mailsTo(account.email);
    assert.ok(mail?.content.includes(`${RESET_LINK_BASE}?token=${token}`));
    assert.match(mail.content, /text\/plain/);
    assert.match(mail.content, /text\/html/);

    const [stored] = await tokensOf(account.userId);
    assert.notEqual(stored?.tokenHash, token);
    const lifetimeMs = (stored?.expiresAt.getTime() ?? 0) - (stored?.createdAt.getTime() ?? 0);
    assert.equal(lifetimeMs, 60 * 60 * SECOND_MS);

    const reset = await post("/reset-password", { token, newPassword: NEW_PASSWORD });
    assert.deepEqual(reset, { status: 204, body: null, setCookie: null });

    assert.equal((await post("/refresh", { refreshToken: account.refreshToken })).status, 401);
    assert.equal((await login(account.email, OLD_PASSWORD)).status, 401);
    assert.equal((await login(account.email, NEW_PASSWORD)).status, 200);
  });

  it("C1: finds the account when the email has capitals and spaces", async () => {
    const account = await registerAccount();
    const response = await post("/forgot-password", { email: ` ${account.email.toUpperCase()} ` });

    assert.equal(response.status, 204);
    await waitFor("the reset email", () => inbox.mailsTo(account.email).length === 1);
  });

  it("C2: an unknown email gets the same answer and no email", async () => {
    const account = await registerAccount();
    const unknownEmail = `unknown-${suffix}@example.com`;
    const unknown = await post("/forgot-password", { email: unknownEmail });
    const known = await post("/forgot-password", { email: account.email });

    assert.deepEqual(unknown, { status: 204, body: null, setCookie: null });
    assert.deepEqual(known, unknown);
    await waitFor("the known account's email", () => inbox.mailsTo(account.email).length === 1);
    assert.equal(inbox.mailsTo(unknownEmail).length, 0);
  });

  it("C2: answers before it works on the account", async () => {
    const account = await registerAccount();

    await database.db.transaction(async (tx) => {
      await tx.select({ id: users.id }).from(users).where(eq(users.id, account.userId)).for("update");
      const response = await post("/forgot-password", { email: account.email });
      assert.equal(response.status, 204);
      assert.equal(inbox.mailsTo(account.email).length, 0);
    });

    await waitFor("the reset email", () => inbox.mailsTo(account.email).length === 1);
  });

  it("C3: expired, used, unknown and missing tokens get the same error", async () => {
    const account = await registerAccount();
    const expiredToken = await requestToken(account.email);
    await database.db
      .update(passwordResetTokens)
      .set({ expiresAt: new Date(Date.now() - SECOND_MS) })
      .where(eq(passwordResetTokens.userId, account.userId));
    await endCooldown(account.userId);
    const usedToken = await requestToken(account.email);
    assert.equal((await post("/reset-password", { token: usedToken, newPassword: NEW_PASSWORD })).status, 204);

    for (const token of [expiredToken, usedToken, "invented", "", undefined, null, 42, { a: 1 }]) {
      const response = await post("/reset-password", { token, newPassword: "another-password" });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, INVALID_TOKEN_BODY);
    }
    assert.equal((await login(account.email, NEW_PASSWORD)).status, 200);
  });

  it("C3: a reset also uses up the account's other links", async () => {
    const account = await registerAccount();
    const firstToken = await requestToken(account.email);
    await endCooldown(account.userId);
    const secondToken = await requestToken(account.email);

    assert.equal((await post("/reset-password", { token: secondToken, newPassword: NEW_PASSWORD })).status, 204);
    assert.equal((await post("/reset-password", { token: firstToken, newPassword: NEW_PASSWORD })).status, 400);
    const unusedTokens = await database.db
      .select({ id: passwordResetTokens.id })
      .from(passwordResetTokens)
      .where(and(eq(passwordResetTokens.userId, account.userId), isNull(passwordResetTokens.usedAt)));
    assert.equal(unusedTokens.length, 0);
  });

  it("C4: only one of the parallel resets with the same link succeeds", async () => {
    const account = await registerAccount();
    const token = await requestToken(account.email);
    const passwords = ["parallel-one", "parallel-two", "parallel-three", "parallel-four"];
    const responses = await Promise.all(
      passwords.map((newPassword) => post("/reset-password", { token, newPassword })),
    );

    const statuses = responses.map((response) => response.status);
    assert.deepEqual([...statuses].sort(), [204, 400, 400, 400]);
    const winningPassword = passwords[statuses.indexOf(204)] ?? "";
    assert.equal((await login(account.email, winningPassword)).status, 200);
  });

  it("C4: parallel resets with two links of the same account do not fail on a deadlock", async () => {
    const account = await registerAccount();
    const firstToken = await requestToken(account.email);
    await endCooldown(account.userId);
    const secondToken = await requestToken(account.email);
    const responses = await Promise.all(
      [firstToken, secondToken].map((token) => post("/reset-password", { token, newPassword: NEW_PASSWORD })),
    );

    assert.deepEqual(responses.map((response) => response.status).sort(), [204, 400]);
  });

  it("C6: one email per minute for each account, also with parallel requests", async () => {
    const account = await registerAccount();
    const other = await registerAccount();
    await Promise.all(Array.from({ length: 5 }, () => post("/forgot-password", { email: account.email })));
    await waitFor("the first email", () => inbox.mailsTo(account.email).length > 0);
    await post("/forgot-password", { email: account.email });
    await requestToken(other.email);

    assert.equal(inbox.mailsTo(account.email).length, 1);
    assert.equal((await tokensOf(account.userId)).length, 1);

    await endCooldown(account.userId);
    await requestToken(account.email);
    assert.equal(inbox.mailsTo(account.email).length, 2);
  });

  it("C7: invalid input gets 400, never 500", async () => {
    const invalidEmailBodies = [undefined, [], {}, { email: null }, { email: 42 }, { email: ["a@b.it"] }, { email: "nope" }];
    for (const body of invalidEmailBodies) {
      const response = await post("/forgot-password", body);
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: "Invalid email", code: "auth.invalidEmail" });
    }

    const invalidPasswordBodies = [undefined, [], { token: "x" }, { token: "x", newPassword: 12345678 }, { token: "x", newPassword: "short" }];
    for (const body of invalidPasswordBodies) {
      const response = await post("/reset-password", body);
      assert.equal(response.status, 400);
      assert.equal((response.body as { code?: string }).code, "auth.passwordTooShort");
    }
  });

  it("a short password does not use up the link", async () => {
    const account = await registerAccount();
    const token = await requestToken(account.email);

    assert.equal((await post("/reset-password", { token, newPassword: "short" })).status, 400);
    assert.equal((await post("/reset-password", { token, newPassword: NEW_PASSWORD })).status, 204);
  });

  it("I1: changing the password while signed in still works", async () => {
    const account = await registerAccount();
    const accessToken = await accessTokenOf(account.email, OLD_PASSWORD);
    const response = await authorizedRequest("PATCH", "/auth/password", accessToken, {
      currentPassword: OLD_PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    assert.equal(response.status, 204);
    assert.equal((await post("/refresh", { refreshToken: account.refreshToken })).status, 401);
    assert.equal((await login(account.email, NEW_PASSWORD)).status, 200);
  });

  it("C5: a refresh that overlaps a reset does not keep the session", async () => {
    const account = await registerAccount();
    const { result, waitedForReset } = await resetPasswordDuring(account.userId, () =>
      post("/refresh", { refreshToken: account.refreshToken }),
    );

    assert.equal(waitedForReset, true);
    assert.equal(result.status, 401);
    assert.equal((await activeSessionsOf(account.userId)).length, 0);
  });

  it("C5: a login with the old password that overlaps a reset opens no session", async () => {
    const account = await registerAccount();
    const { result, waitedForReset } = await resetPasswordDuring(account.userId, () =>
      login(account.email, OLD_PASSWORD),
    );

    assert.equal(waitedForReset, true);
    assert.equal(result.status, 401);
    assert.equal((result.body as { code?: string }).code, "auth.invalidCredentials");
    assert.equal(result.setCookie, null);
    assert.equal((await activeSessionsOf(account.userId)).length, 0);
  });

  it("C5: a password change that overlaps a reset does not overwrite it", async () => {
    const account = await registerAccount();
    const accessToken = await accessTokenOf(account.email, OLD_PASSWORD);
    const { result } = await resetPasswordDuring(account.userId, () =>
      authorizedRequest("PATCH", "/auth/password", accessToken, {
        currentPassword: OLD_PASSWORD,
        newPassword: "overlapping-password",
      }),
    );

    assert.equal(result.status, 401);
    assert.equal(((await result.json()) as { code?: string }).code, "auth.currentPasswordWrong");
    assert.equal((await activeSessionsOf(account.userId)).length, 0);
    assert.equal((await login(account.email, NEW_PASSWORD)).status, 200);
  });

  it("changing the password while signed in uses up the pending links", async () => {
    const account = await registerAccount();
    const token = await requestToken(account.email);
    const accessToken = await accessTokenOf(account.email, OLD_PASSWORD);
    const changed = await authorizedRequest("PATCH", "/auth/password", accessToken, {
      currentPassword: OLD_PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    assert.equal(changed.status, 204);
    const reset = await post("/reset-password", { token, newPassword: "from-old-link" });
    assert.deepEqual(reset.body, INVALID_TOKEN_BODY);
  });

  it("the coach's reset uses up the client's pending links and closes the sessions", async () => {
    const coach = await registerAccount();
    const athlete = await registerAccount();
    await database.db.update(users).set({ role: "coach" }).where(eq(users.id, coach.userId));
    await database.db.insert(coachAthletes).values({ coachId: coach.userId, athleteId: athlete.userId });
    const token = await requestToken(athlete.email);
    const accessToken = await accessTokenOf(coach.email, OLD_PASSWORD);
    const changed = await authorizedRequest(
      "POST",
      `/coach/clients/${athlete.userId}/reset-password`,
      accessToken,
      { password: NEW_PASSWORD },
    );

    assert.equal(changed.status, 200);
    assert.deepEqual(await changed.json(), { ok: true });
    assert.equal((await activeSessionsOf(athlete.userId)).length, 0);
    const reset = await post("/reset-password", { token, newPassword: "from-old-link" });
    assert.deepEqual(reset.body, INVALID_TOKEN_BODY);
    assert.equal((await login(athlete.email, NEW_PASSWORD)).status, 200);
  });

  it("both routes reject an untrusted origin and too many attempts", async () => {
    const requests = [
      { path: "/forgot-password", body: { email: `limit-${suffix}@example.com` }, allowedStatus: 204 },
      { path: "/reset-password", body: { token: "invented", newPassword: NEW_PASSWORD }, allowedStatus: 400 },
    ];

    for (const { path, body, allowedStatus } of requests) {
      const untrusted = await post(path, body, { origin: "https://evil.example.com" });
      assert.equal(untrusted.status, 403);

      const clientIp = nextClientIp();
      for (let attempt = 0; attempt < 10; attempt += 1) {
        assert.equal((await post(path, body, { clientIp })).status, allowedStatus);
      }
      const limited = await post(path, body, { clientIp });
      assert.equal(limited.status, 429);
      assert.equal((limited.body as { code?: string }).code, "common.tooManyAttempts");
    }
  });

  for (const missingVariable of ["SMTP_HOST", "RESET_LINK_BASE"]) {
    it(`without ${missingVariable} it answers 204, sends nothing and warns without private data`, async (context) => {
      const account = await registerAccount();
      const logs = captureLogs(context);
      const configuredValue = process.env[missingVariable];
      process.env[missingVariable] = "";

      try {
        assert.equal((await post("/forgot-password", { email: account.email })).status, 204);
        await waitFor("the warning", () => logs.length > 0);
      } finally {
        process.env[missingVariable] = configuredValue;
      }

      assert.equal(inbox.mailsTo(account.email).length, 0);
      assert.equal((await tokensOf(account.userId)).length, 0);
      assert.doesNotMatch(logs.join("\n"), /@|token=|https?:/);
    });
  }

  it("a refused email is logged without the address or the link", async (context) => {
    const account = await registerAccount();
    const logs = captureLogs(context);
    inbox.setRejectsRecipients(true);

    try {
      assert.equal((await post("/forgot-password", { email: account.email })).status, 204);
      await waitFor("the error log", () => logs.length > 0);
    } finally {
      inbox.setRejectsRecipients(false);
    }

    assert.match(logs.join("\n"), /EENVELOPE/);
    assert.doesNotMatch(logs.join("\n"), /@|token=|https?:/);
  });

  it("a database error is logged without the address", async (context) => {
    const logs = captureLogs(context);
    // Postgres rejects a NUL byte in text, and Drizzle quotes the parameter in its message.
    const response = await post("/forgot-password", { email: `nul\u0000-${suffix}@example.com` });

    assert.equal(response.status, 204);
    await waitFor("the error log", () => logs.length > 0);
    assert.ok(!logs.join("\n").includes(suffix));
  });
});
