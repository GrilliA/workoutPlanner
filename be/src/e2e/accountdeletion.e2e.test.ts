import "dotenv/config";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it, mock } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { eq, sql } from "drizzle-orm";
import { addRomeDays, todayInRome } from "../utils/romeCalendar";
import { hashOpaqueToken, signAccessToken } from "../utils/accessToken";

type JsonObject = Record<string, unknown>;
type ApiResponse = { status: number; body: unknown; headers: Headers };
type Account = { id: number; email: string; token: string; refreshToken: string; isAthlete: boolean };
type TrainedAthlete = { athlete: Account; workoutId: number; sessionId: number };
type DatabaseModule = typeof import("../db");
type SchemaModule = typeof import("../db/schema");

const PASSWORD = "smoketest-password";
const ACCOUNT_PATH = "/api/auth/account";
const PAYMENT_CENTS = 8000;
const MAX_ATTEMPTS = 10;

const today = todayInRome();

const requireScratchDatabase = (): void => {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const databaseName = databaseUrl ? new URL(databaseUrl).pathname.replace(/^\//, "") : "";

  if (!databaseName || databaseName === "workout_planner") {
    throw new Error("Point DATABASE_URL at a scratch database for the e2e smoke.");
  }

  if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error("JWT_ACCESS_SECRET is required for e2e smoke");
  }
};

const asObject = (value: unknown): JsonObject => {
  assert.equal(typeof value, "object", `expected object, got ${typeof value}`);
  assert.ok(value !== null);
  return value as JsonObject;
};

const assertStatus = (response: ApiResponse, status: number): void => {
  assert.equal(response.status, status, `status ${response.status}: ${JSON.stringify(response.body)}`);
};

const assertCode = (response: ApiResponse, status: number, code: string): void => {
  assertStatus(response, status);
  assert.equal(asObject(response.body).code, code);
};

const uniqueSuffix = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

describe("account deletion smoke (K2)", { concurrency: false }, () => {
  let server: Server | undefined;
  let baseUrl = "";
  let database: DatabaseModule;
  let schema: SchemaModule;

  const api = async (
    method: string,
    path: string,
    options: { account?: Account; mobile?: boolean; origin?: string; body?: unknown } = {},
  ): Promise<ApiResponse> => {
    const headers = new Headers({ Accept: "application/json" });

    if (options.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    if (options.account) {
      headers.set("Authorization", `Bearer ${options.account.token}`);
    }
    if (options.mobile || options.account?.isAthlete) {
      headers.set("X-Client", "mobile");
    }
    if (options.origin) {
      headers.set("Origin", options.origin);
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const text = await response.text();
    const isJson = response.headers.get("content-type")?.includes("application/json") ?? false;
    const body: unknown = isJson ? JSON.parse(text) : text || null;

    return { status: response.status, body, headers: response.headers };
  };

  const accountFrom = (response: ApiResponse, email: string, isAthlete: boolean): Account => {
    const payload = asObject(response.body);
    return {
      id: Number(asObject(payload.user).id),
      email,
      token: String(payload.accessToken),
      refreshToken: String(payload.refreshToken),
      isAthlete,
    };
  };

  const register = async (label: string, isAthlete: boolean): Promise<Account> => {
    const email = `deletion.${label}.${uniqueSuffix()}@example.com`;
    const registered = await api("POST", "/api/auth/register", {
      mobile: isAthlete,
      body: { email, password: PASSWORD, name: `Deletion ${label}` },
    });
    assertStatus(registered, 201);
    return accountFrom(registered, email, isAthlete);
  };

  const deleteAccount = (account: Account, password: unknown = PASSWORD): Promise<ApiResponse> =>
    api("DELETE", ACCOUNT_PATH, { account, body: { password } });

  const link = async (coach: Account, athlete: Account): Promise<void> => {
    const invite = await api("GET", "/api/coach/invite-code", { account: coach });
    assertStatus(invite, 200);
    const linked = await api("POST", "/api/athlete/coach/link", {
      account: athlete,
      body: { code: asObject(invite.body).code },
    });
    assertStatus(linked, 201);
  };

  /** A linked athlete with an assigned program, a day swap and an open session with one set. */
  const newTrainedAthlete = async (label: string, coach: Account): Promise<TrainedAthlete> => {
    const athlete = await register(label, true);
    await link(coach, athlete);

    const assigned = await api("POST", "/api/coach/assignments", {
      account: coach,
      body: {
        athleteId: athlete.id,
        startsAt: today,
        expiresAt: addRomeDays(today, 27),
        program: { name: "Forza", days: [{ name: "Giorno 1", exercises: [{ name: "Panca" }] }] },
      },
    });
    assertStatus(assigned, 201);
    const workoutId = Number(asObject(asObject(assigned.body).workout).id);

    const [exercise] = await database.db
      .select({ id: schema.exercises.id, dayId: schema.exercises.workoutDayId })
      .from(schema.exercises)
      .where(eq(schema.exercises.workoutId, workoutId));

    const swapped = await api("POST", `/api/workouts/${workoutId}/schedule/overrides`, {
      account: athlete,
      body: { scheduledDate: addRomeDays(today, 1), workoutDayId: exercise.dayId },
    });
    assertStatus(swapped, 201);

    const started = await api("POST", `/api/workouts/${workoutId}/sessions`, { account: athlete, body: {} });
    assertStatus(started, 201);
    const sessionId = Number(asObject(started.body).id);

    const logged = await api("PUT", `/api/sessions/${sessionId}/sets/${exercise.id}/1`, {
      account: athlete,
      body: { reps: 8, weightKg: 60 },
    });
    assertStatus(logged, 200);

    return { athlete, workoutId, sessionId };
  };

  const recordSubscriptionPayment = async (coach: Account, athlete: Account): Promise<void> => {
    const offer = await api("POST", "/api/coach/offers", {
      account: coach,
      body: { name: "Mensile", priceCents: PAYMENT_CENTS, periodUnit: "month", periodCount: 1 },
    });
    assertStatus(offer, 201);

    const subscription = await api("PUT", `/api/coach/clients/${athlete.id}/subscription`, {
      account: coach,
      body: {
        offerId: asObject(offer.body).id,
        startedOn: addRomeDays(today, -45),
        paidThrough: addRomeDays(today, -15),
      },
    });
    assertStatus(subscription, 201);

    const payment = await api("POST", `/api/coach/clients/${athlete.id}/payments`, {
      account: coach,
      body: { amountCents: PAYMENT_CENTS, paidOn: today, method: "cash" },
    });
    assertStatus(payment, 201);
  };

  const readBusiness = async (coach: Account): Promise<unknown> => {
    const business = await api("GET", "/api/coach/business", { account: coach });
    assertStatus(business, 200);
    return business.body;
  };

  const findUser = async (userId: number) => {
    const [user] = await database.db.select().from(schema.users).where(eq(schema.users.id, userId));
    return user ?? null;
  };

  /**
   * Every row that points at the user, by "table.column". The foreign keys come from the
   * database, so a table added later is checked too.
   */
  const rowsPointingAt = async (userId: number): Promise<Record<string, unknown[]>> => {
    const foreignKeys = await database.db.execute<{ table: string; column: string }>(sql`
      select c.conrelid::regclass::text as "table", a.attname as "column"
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      where c.contype = 'f' and c.confrelid = 'users'::regclass
      order by 1, 2`);
    assert.ok(foreignKeys.rows.length >= 14, "every foreign key to users is read");

    const found: Record<string, unknown[]> = {};
    for (const { table, column } of foreignKeys.rows) {
      const result = await database.db.execute(
        sql`select * from ${sql.identifier(table)} where ${sql.identifier(column)} = ${userId} order by id`,
      );
      if (result.rows.length > 0) {
        found[`${table}.${column}`] = result.rows;
      }
    }
    return found;
  };

  const trainingOf = async (trained: TrainedAthlete) => {
    const sessions = await database.db
      .select()
      .from(schema.workoutSessions)
      .where(eq(schema.workoutSessions.workoutId, trained.workoutId));
    const sets = await database.db
      .select()
      .from(schema.loggedSets)
      .where(eq(schema.loggedSets.sessionId, trained.sessionId));
    const exercises = await database.db
      .select()
      .from(schema.exercises)
      .where(eq(schema.exercises.workoutId, trained.workoutId));
    const days = await database.db
      .select()
      .from(schema.workoutDays)
      .where(eq(schema.workoutDays.workoutId, trained.workoutId));
    return { sessions, sets, exercises, days };
  };

  const NO_TRAINING = { sessions: [], sets: [], exercises: [], days: [] };

  const snapshotOf = async (trained: TrainedAthlete) => ({
    user: await findUser(trained.athlete.id),
    rows: await rowsPointingAt(trained.athlete.id),
    training: await trainingOf(trained),
  });

  const assertAnonymous = async (trained: TrainedAthlete): Promise<void> => {
    const { athlete } = trained;
    const user = await findUser(athlete.id);
    assert.ok(user);
    assert.equal(user.name, null);
    assert.equal(user.email, `deleted:${athlete.id}`);
    assert.ok(!user.passwordHash.startsWith("$2"), "no bcrypt hash is left");
    assert.deepEqual(Object.keys(await rowsPointingAt(athlete.id)), ["client_subscriptions.athlete_id"]);
    assert.deepEqual(await trainingOf(trained), NO_TRAINING);
  };

  before(async () => {
    requireScratchDatabase();

    const [{ app }, databaseModule, schemaModule] = await Promise.all([
      import("../app"),
      import("../db"),
      import("../db/schema"),
    ]);

    server = app.listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    database = databaseModule;
    schema = schemaModule;
  });

  after(async () => {
    if (server) {
      const httpServer = server;
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => (error ? reject(error) : resolve()));
        httpServer.closeAllConnections();
      });
    }

    if (database) {
      await database.closeDb();
    }
  });

  it("C1: a deleted coach leaves programs, sessions and sets to every athlete", async () => {
    const coach = await register("coach-c1", false);
    const first = await newTrainedAthlete("first-c1", coach);
    const second = await newTrainedAthlete("second-c1", coach);
    const former = await newTrainedAthlete("former-c1", coach);
    await recordSubscriptionPayment(coach, first.athlete);
    assertStatus(await api("DELETE", "/api/athlete/coach", { account: former.athlete }), 200);

    const athletes = [first, second, former];
    const trainingBefore = await Promise.all(athletes.map(trainingOf));

    const deleted = await deleteAccount(coach);
    assertStatus(deleted, 204);
    assert.equal(deleted.body, null);
    assert.match(deleted.headers.get("set-cookie") ?? "", /^refresh_token=;.*Path=\/api\/auth/);

    assert.equal(await findUser(coach.id), null);
    assert.deepEqual(await rowsPointingAt(coach.id), {});
    assert.deepEqual(await Promise.all(athletes.map(trainingOf)), trainingBefore);

    for (const { athlete, workoutId } of athletes) {
      const [workout] = await database.db
        .select()
        .from(schema.workouts)
        .where(eq(schema.workouts.id, workoutId));
      assert.equal(workout.userId, athlete.id);
      assert.equal(workout.isActive, false, "the assigned program is revoked as in an unlink");

      const coachOfAthlete = await api("GET", "/api/athlete/coach", { account: athlete });
      assertStatus(coachOfAthlete, 200);
      assert.deepEqual(coachOfAthlete.body, { coach: null, coaching: null });
      assertStatus(await api("GET", "/api/athlete/home", { account: athlete }), 200);
      assertStatus(await api("GET", `/api/workouts/${workoutId}`, { account: athlete }), 200);
    }
  });

  it("C2: an athlete without subscriptions disappears with all their data", async () => {
    const coach = await register("coach-c2", false);
    const trained = await newTrainedAthlete("athlete-c2", coach);

    assertStatus(await deleteAccount(trained.athlete), 204);

    assert.equal(await findUser(trained.athlete.id), null);
    assert.deepEqual(await rowsPointingAt(trained.athlete.id), {});
    assert.deepEqual(await trainingOf(trained), NO_TRAINING);
    const clients = await api("GET", "/api/coach/clients", { account: coach });
    assert.deepEqual(clients.body, []);
  });

  it("C3: a paying client becomes anonymous and Business matches a normal unlink", async () => {
    const coach = await register("coach-c3", false);
    const twinCoach = await register("twin-c3", false);
    const trained = await newTrainedAthlete("athlete-c3", coach);
    const twin = await newTrainedAthlete("twin-athlete-c3", twinCoach);
    await recordSubscriptionPayment(coach, trained.athlete);
    await recordSubscriptionPayment(twinCoach, twin.athlete);
    const paymentsPath = `/api/coach/clients/${trained.athlete.id}/payments`;
    const paymentsBefore = await api("GET", paymentsPath, { account: coach });
    assertStatus(paymentsBefore, 200);

    assertStatus(await deleteAccount(trained.athlete), 204);
    assertStatus(await api("DELETE", "/api/athlete/coach", { account: twin.athlete }), 200);

    await assertAnonymous(trained);
    assert.deepEqual(await readBusiness(coach), await readBusiness(twinCoach));

    const paymentsAfter = await api("GET", paymentsPath, { account: coach });
    assertStatus(paymentsAfter, 200);
    const withoutUndo = (body: unknown) =>
      (body as JsonObject[]).map((payment) => ({ ...payment, canUndo: false }));
    assert.equal((paymentsAfter.body as JsonObject[]).length, 1);
    assert.deepEqual(paymentsAfter.body, withoutUndo(paymentsBefore.body));

    for (const path of ["clients", "assignments", "dashboard", "today", "business"]) {
      const read = await api("GET", `/api/coach/${path}`, { account: coach });
      assertStatus(read, 200);
      const text = JSON.stringify(read.body);
      assert.ok(!text.includes("deleted:"), `${path} shows the placeholder`);
      assert.ok(!text.includes(trained.athlete.email), `${path} shows the old email`);
    }
    assertStatus(await api("GET", `/api/coach/clients/${trained.athlete.id}`, { account: coach }), 404);
  });

  it("C3: an ex client with an ended subscription leaves Business unchanged", async () => {
    const coach = await register("coach-c3-former", false);
    const newCoach = await register("coach-c3-new", false);
    const trained = await newTrainedAthlete("athlete-c3-former", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    assertStatus(await api("DELETE", "/api/athlete/coach", { account: trained.athlete }), 200);
    await link(newCoach, trained.athlete);
    const businessBefore = await readBusiness(coach);

    assertStatus(await deleteAccount(trained.athlete), 204);

    await assertAnonymous(trained);
    assert.deepEqual(await readBusiness(coach), businessBefore);
  });

  it("C3: a row of a deleted client reaches the coach without name and with an empty email", async () => {
    const coach = await register("coach-c3-label", false);
    const trained = await newTrainedAthlete("athlete-c3-label", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    assertStatus(await deleteAccount(trained.athlete), 204);

    // Written straight into the database: the API refuses it (see R2 below).
    const [lateWorkout] = await database.db
      .insert(schema.workouts)
      .values({ userId: trained.athlete.id, createdByUserId: coach.id, name: "Late" })
      .returning();
    await database.db.insert(schema.programAssignments).values({
      workoutId: lateWorkout.id,
      coachId: coach.id,
      athleteId: trained.athlete.id,
      startsAt: today,
      expiresAt: addRomeDays(today, 5),
      status: "active",
    });

    const assignments = await api("GET", "/api/coach/assignments", { account: coach });
    const dashboard = await api("GET", "/api/coach/dashboard", { account: coach });
    const rows = [
      (assignments.body as JsonObject[])[0],
      (asObject(dashboard.body).upcomingExpirations as JsonObject[])[0],
    ];
    for (const row of rows) {
      assert.equal(row.athleteName, null);
      assert.equal(row.athleteEmail, "");
    }
  });

  it("C4: a wrong or missing password changes nothing", async () => {
    const coach = await register("coach-c4", false);
    const trained = await newTrainedAthlete("athlete-c4", coach);
    const coachRowsBefore = await rowsPointingAt(coach.id);
    const before = await snapshotOf(trained);

    assertCode(await deleteAccount(trained.athlete, "wrong-password"), 401, "auth.currentPasswordWrong");
    assertCode(await deleteAccount(coach, "wrong-password"), 401, "auth.currentPasswordWrong");
    assertCode(await deleteAccount(trained.athlete, ""), 400, "auth.passwordRequired");
    assertCode(await deleteAccount(trained.athlete, 12345678), 400, "auth.passwordRequired");
    assertCode(await api("DELETE", ACCOUNT_PATH, { account: coach }), 400, "auth.passwordRequired");
    assertCode(await api("DELETE", ACCOUNT_PATH, { body: { password: PASSWORD } }), 401, "common.unauthorized");
    const fromUnknownOrigin = await api("DELETE", ACCOUNT_PATH, {
      account: coach,
      origin: "https://evil.example",
      body: { password: PASSWORD },
    });
    assertCode(fromUnknownOrigin, 403, "common.forbidden");

    assert.deepEqual(await snapshotOf(trained), before);
    assert.deepEqual(await rowsPointingAt(coach.id), coachRowsBefore);
    assertStatus(await api("GET", "/api/auth/me", { account: trained.athlete }), 200);
  });

  it("C4: guesses are limited per account, whatever email the body carries", async () => {
    const guessed = await register("guessed", false);
    const other = await register("other", false);

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const guess = await api("DELETE", ACCOUNT_PATH, {
        account: guessed,
        body: { password: "wrong-password", email: `${attempt}@example.com` },
      });
      assertCode(guess, 401, "auth.currentPasswordWrong");
    }

    const refused = await deleteAccount(guessed);
    assertCode(refused, 429, "common.tooManyAttempts");
    assert.ok(Number(refused.headers.get("retry-after")) > 0);
    assert.ok(await findUser(guessed.id));
    assertStatus(await deleteAccount(other), 204);
  });

  it("C5 and C6: old tokens answer 401 and the email registers again as a new account", async () => {
    const coach = await register("coach-c5", false);
    const removed = await register("removed-c5", true);
    const trained = await newTrainedAthlete("anonymous-c5", coach);
    await recordSubscriptionPayment(coach, trained.athlete);

    for (const account of [removed, trained.athlete]) {
      assertStatus(await deleteAccount(account), 204);

      assertCode(await api("GET", "/api/auth/me", { account }), 401, "common.unauthorized");
      assertCode(await api("GET", "/api/athlete/home", { account }), 401, "common.unauthorized");
      assertCode(await deleteAccount(account), 401, "common.unauthorized");
      const refreshed = await api("POST", "/api/auth/refresh", {
        mobile: true,
        body: { refreshToken: account.refreshToken },
      });
      assertCode(refreshed, 401, "common.unauthorized");
      const credentials = { email: account.email, password: PASSWORD };
      const login = await api("POST", "/api/auth/login", { mobile: true, body: credentials });
      assertCode(login, 401, "auth.invalidCredentials");

      const registered = await api("POST", "/api/auth/register", { mobile: true, body: credentials });
      assertStatus(registered, 201);
      const newAccount = accountFrom(registered, account.email, true);
      assert.notEqual(newAccount.id, account.id);
      assertCode(await api("GET", "/api/auth/me", { account }), 401, "common.unauthorized");
      assertStatus(await api("GET", "/api/auth/me", { account: newAccount }), 200);
    }
  });

  it("C5: a login that ends after the deletion cannot open the anonymous account", async () => {
    const coach = await register("coach-late-login", false);
    const trained = await newTrainedAthlete("late-login", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    assertStatus(await deleteAccount(trained.athlete), 204);

    const { createRefreshSession } = await import("../modules/auth/services/refreshToken");
    const lateRefreshToken = await createRefreshSession(trained.athlete.id);
    const refreshed = await api("POST", "/api/auth/refresh", {
      mobile: true,
      body: { refreshToken: lateRefreshToken },
    });
    assertCode(refreshed, 401, "common.unauthorized");
  });

  it("C7: parallel deletions of the same account never answer 500", async () => {
    const coach = await register("coach-c7", false);
    const anonymous = await newTrainedAthlete("anonymous-c7", coach);
    await recordSubscriptionPayment(coach, anonymous.athlete);
    const removed = await newTrainedAthlete("removed-c7", coach);

    for (const account of [anonymous.athlete, removed.athlete, coach]) {
      const responses = await Promise.all(Array.from({ length: 4 }, () => deleteAccount(account)));
      const statuses = responses.map((response) => response.status);
      assert.ok(statuses.includes(204), `one request deletes: ${statuses.join(", ")}`);
      assert.ok(
        statuses.every((status) => status === 204 || status === 401),
        `only 204 or 401: ${statuses.join(", ")}`,
      );
    }
  });

  it("C7: a coach and their clients, linked and not, delete their accounts together", async () => {
    for (let round = 0; round < 5; round += 1) {
      const coach = await register(`coach-together-${round}`, false);
      const linked = await newTrainedAthlete(`linked-${round}`, coach);
      const former = await newTrainedAthlete(`former-${round}`, coach);
      await recordSubscriptionPayment(coach, linked.athlete);
      await recordSubscriptionPayment(coach, former.athlete);
      assertStatus(await api("DELETE", "/api/athlete/coach", { account: former.athlete }), 200);

      const responses = await Promise.all([
        deleteAccount(linked.athlete),
        deleteAccount(coach),
        deleteAccount(former.athlete),
      ]);

      responses.forEach((response) => assertStatus(response, 204));
      assert.equal(await findUser(coach.id), null);
      for (const trained of [linked, former]) {
        assert.deepEqual(await rowsPointingAt(trained.athlete.id), {});
        assert.deepEqual(await trainingOf(trained), NO_TRAINING);
      }
    }
  });

  it("I1: a normal unlink still ends the subscription, revokes the program and keeps the data", async () => {
    const coach = await register("coach-i1", false);
    const trained = await newTrainedAthlete("athlete-i1", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    const trainingBefore = await trainingOf(trained);
    const clientPath = `/api/coach/clients/${trained.athlete.id}`;

    assertStatus(await api("DELETE", clientPath, { account: coach }), 200);
    assertCode(await api("DELETE", clientPath, { account: coach }), 404, "coaching.clientNotFound");

    const rows = await rowsPointingAt(trained.athlete.id);
    assert.equal(rows["coach_athletes.athlete_id"], undefined);
    assert.equal(asObject(rows["program_assignments.athlete_id"][0]).status, "revoked");
    assert.equal(asObject(rows["workouts.user_id"][0]).is_active, false);
    const detail = await api("GET", `${clientPath}/subscription`, { account: coach });
    assert.equal(asObject(asObject(detail.body).subscription).endedOn, today);
    assert.deepEqual(await trainingOf(trained), trainingBefore);
  });

  it("I2: a valid token works as before, one signed for another email does not", async () => {
    const athlete = await register("athlete-i2", true);
    const me = await api("GET", "/api/auth/me", { account: athlete });
    assertStatus(me, 200);
    const user = { id: athlete.id, email: athlete.email, name: "Deletion athlete-i2", role: "athlete" as const };
    assert.deepEqual(me.body, { user });

    const tokenOfAnotherEmail = signAccessToken({ ...user, email: "someone.else@example.com" });
    const refused = await api("GET", "/api/auth/me", { account: { ...athlete, token: tokenOfAnotherEmail } });
    assertCode(refused, 401, "common.unauthorized");
  });

  it("a user with a past athlete subscription becomes anonymous whatever the role, coach data included", async () => {
    const formerCoach = await register("coach-r5-former", false);
    const person = await register("person-r5", true);
    await link(formerCoach, person);
    await recordSubscriptionPayment(formerCoach, person);
    assertStatus(await api("DELETE", "/api/athlete/coach", { account: person }), 200);
    // No route changes a role today.
    await database.db.update(schema.users).set({ role: "coach" }).where(eq(schema.users.id, person.id));
    const businessBefore = await readBusiness(formerCoach);

    const client = await newTrainedAthlete("client-r5", person);
    await recordSubscriptionPayment(person, client.athlete);
    const template = await api("POST", "/api/coach/templates/program", {
      account: person,
      body: { name: "Modello", days: [{ name: "Giorno 1", exercises: [{ name: "Panca" }] }] },
    });
    assertStatus(template, 201);
    const trainingBefore = await trainingOf(client);

    assertStatus(await deleteAccount(person), 204);

    const user = await findUser(person.id);
    assert.equal(user?.email, `deleted:${person.id}`);
    assert.deepEqual(Object.keys(await rowsPointingAt(person.id)), ["client_subscriptions.athlete_id"]);
    assert.deepEqual(await readBusiness(formerCoach), businessBefore);

    assert.deepEqual(await trainingOf(client), trainingBefore);
    const clientRows = await rowsPointingAt(client.athlete.id);
    assert.equal(clientRows["coach_athletes.athlete_id"], undefined);
    assert.equal(asObject(clientRows["workouts.user_id"][0]).is_active, false);
    const coachOfClient = await api("GET", "/api/athlete/coach", { account: client.athlete });
    assert.deepEqual(coachOfClient.body, { coach: null, coaching: null });
  });

  // The tests from here on replace the registered steps while they run.

  /**
   * Deletes the account while `write` is running: the write starts when the deletion holds its
   * locks, and the deletion goes on only once the write waits for it.
   */
  const deleteDuring = async (account: Account, write: () => Promise<ApiResponse>): Promise<ApiResponse> => {
    const [{ accountDeletionSteps }, { setAccountDeletionSteps }] = await Promise.all([
      import("../routes"),
      import("../modules/auth"),
    ]);
    let writing: Promise<ApiResponse> | undefined;

    setAccountDeletionSteps({
      ...accountDeletionSteps,
      hasLink: async (tx, userId) => {
        const hasLink = await accountDeletionSteps.hasLink(tx, userId);
        writing ??= write();
        const backend = await tx.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`);
        const { pid } = backend.rows[0];

        for (let poll = 0; poll < 100; poll += 1) {
          const waiting = await database.db.execute(
            sql`select pid from pg_stat_activity where ${pid}::int = any(pg_blocking_pids(pid))`,
          );
          if (waiting.rows.length > 0) {
            return hasLink;
          }
          await delay(50);
        }
        throw new Error("the write never waited for the deletion");
      },
    });

    try {
      assertStatus(await deleteAccount(account), 204);
    } finally {
      setAccountDeletionSteps(accountDeletionSteps);
    }

    assert.ok(writing);
    return writing;
  };

  const PROGRAM = { name: "Meanwhile", days: [{ name: "Giorno 1", exercises: [{ name: "Panca" }] }] };

  for (const source of ["blank", "program", "template"]) {
    it(`R2: an assignment (${source}) saved during the deletion answers 404 and writes nothing`, async () => {
      const coach = await register(`coach-r2-${source}`, false);
      const trained = await newTrainedAthlete(`athlete-r2-${source}`, coach);
      await recordSubscriptionPayment(coach, trained.athlete);
      const template = await api("POST", "/api/coach/templates/program", { account: coach, body: PROGRAM });
      assertStatus(template, 201);
      const sources: Record<string, JsonObject> = {
        blank: {},
        program: { program: PROGRAM },
        template: { templateId: asObject(template.body).id },
      };

      const assigned = await deleteDuring(trained.athlete, () =>
        api("POST", "/api/coach/assignments", {
          account: coach,
          body: {
            athleteId: trained.athlete.id,
            startsAt: today,
            expiresAt: addRomeDays(today, 27),
            ...sources[source],
          },
        }),
      );

      assertStatus(assigned, 404);
      assert.deepEqual(assigned.body, { error: "Client not found" });
      await assertAnonymous(trained);
    });
  }

  it("R2: programs and links created by the athlete during the deletion answer 401 and write nothing", async () => {
    const formerCoach = await register("coach-r2-former", false);
    const newCoach = await register("coach-r2-new", false);
    const invite = await api("GET", "/api/coach/invite-code", { account: newCoach });
    const writes: [string, unknown][] = [
      ["/api/workouts", { name: "Meanwhile" }],
      ["/api/workouts/program", PROGRAM],
      ["/api/athlete/coach/link", { code: asObject(invite.body).code }],
    ];

    for (const [path, body] of writes) {
      const trained = await newTrainedAthlete("athlete-r2-own", formerCoach);
      const { athlete } = trained;
      await recordSubscriptionPayment(formerCoach, athlete);
      assertStatus(await api("DELETE", "/api/athlete/coach", { account: athlete }), 200);

      const written = await deleteDuring(athlete, () => api("POST", path, { account: athlete, body }));

      assert.equal(written.status, 401, `${path}: ${written.status}`);
      await assertAnonymous(trained);
    }
  });

  const passwordHashOf = async (userId: number): Promise<string | undefined> => {
    const [row] = await database.db
      .select({ passwordHash: schema.users.passwordHash })
      .from(schema.users)
      .where(eq(schema.users.id, userId));
    return row?.passwordHash;
  };

  it("N1: a password reset by the coach during the deletion answers 404 and sets no password", async () => {
    const coach = await register("coach-n1", false);
    const trained = await newTrainedAthlete("athlete-n1", coach);
    await recordSubscriptionPayment(coach, trained.athlete);

    const reset = await deleteDuring(trained.athlete, () =>
      api("POST", `/api/coach/clients/${trained.athlete.id}/reset-password`, {
        account: coach,
        body: { password: "another-password" },
      }),
    );

    assertStatus(reset, 404);
    assert.equal(await passwordHashOf(trained.athlete.id), "deleted");
    await assertAnonymous(trained);
  });

  it("N2: a reset link used during the deletion answers 400 and sets no password", async () => {
    const coach = await register("coach-n2", false);
    const trained = await newTrainedAthlete("athlete-n2", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    const token = `reset-${uniqueSuffix()}`;
    await database.db.insert(schema.passwordResetTokens).values({
      userId: trained.athlete.id,
      tokenHash: hashOpaqueToken(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const reset = await deleteDuring(trained.athlete, () =>
      api("POST", "/api/auth/reset-password", { body: { token, newPassword: "another-password" } }),
    );

    assertCode(reset, 400, "auth.resetTokenInvalid");
    assert.equal(await passwordHashOf(trained.athlete.id), "deleted");
    await assertAnonymous(trained);
  });

  it("any error in the transaction leaves the account as it was", async () => {
    const [{ accountDeletionSteps }, { setAccountDeletionSteps }] = await Promise.all([
      import("../routes"),
      import("../modules/auth"),
    ]);
    const coach = await register("coach-rollback", false);
    const trained = await newTrainedAthlete("athlete-rollback", coach);
    await recordSubscriptionPayment(coach, trained.athlete);
    const before = await snapshotOf(trained);

    const failLast = async () => {
      throw new Error("deletion step failed on purpose");
    };
    const logged = mock.method(console, "error", () => {});
    setAccountDeletionSteps({
      ...accountDeletionSteps,
      eraseUserData: [...accountDeletionSteps.eraseUserData, failLast],
    });

    try {
      assertStatus(await deleteAccount(trained.athlete), 500);
    } finally {
      logged.mock.restore();
      setAccountDeletionSteps(accountDeletionSteps);
    }

    assert.deepEqual(await snapshotOf(trained), before);
    assertStatus(await api("GET", "/api/auth/me", { account: trained.athlete }), 200);
  });

  it("a link created while the deletion runs is removed too", async () => {
    const [{ accountDeletionSteps }, { setAccountDeletionSteps }] = await Promise.all([
      import("../routes"),
      import("../modules/auth"),
    ]);
    const formerCoach = await register("coach-former-link", false);
    const newCoach = await register("coach-late-link", false);
    const trained = await newTrainedAthlete("athlete-late-link", formerCoach);
    await recordSubscriptionPayment(formerCoach, trained.athlete);
    assertStatus(await api("DELETE", "/api/athlete/coach", { account: trained.athlete }), 200);

    let isLinked = false;
    setAccountDeletionSteps({
      ...accountDeletionSteps,
      unlinkEveryone: async (tx, userId) => {
        await accountDeletionSteps.unlinkEveryone(tx, userId);
        if (!isLinked) {
          isLinked = true;
          await link(newCoach, trained.athlete);
        }
      },
    });

    try {
      assertStatus(await deleteAccount(trained.athlete), 204);
    } finally {
      setAccountDeletionSteps(accountDeletionSteps);
    }

    assert.ok(isLinked);
    await assertAnonymous(trained);
  });

  it("a deadlock with another write starts the deletion again", async () => {
    const [{ accountDeletionSteps }, { setAccountDeletionSteps }] = await Promise.all([
      import("../routes"),
      import("../modules/auth"),
    ]);
    const coach = await register("coach-deadlock", false);
    const trained = await newTrainedAthlete("athlete-deadlock", coach);
    await recordSubscriptionPayment(coach, trained.athlete);

    let attempts = 0;
    let signalUserLocked = () => {};
    const userLocked = new Promise<void>((resolve) => {
      signalUserLocked = resolve;
    });
    setAccountDeletionSteps({
      ...accountDeletionSteps,
      eraseUserData: [
        async () => {
          attempts += 1;
          signalUserLocked();
        },
        ...accountDeletionSteps.eraseUserData,
      ],
    });

    try {
      let deletion: Promise<ApiResponse> | undefined;
      // Holds the session the deletion wants, then wants the user the deletion holds. The
      // deletion waits first, so Postgres (deadlock_timeout, 1 s) rolls the deletion back.
      await database.db.transaction(async (tx) => {
        await tx
          .select()
          .from(schema.workoutSessions)
          .where(eq(schema.workoutSessions.id, trained.sessionId))
          .for("update");
        deletion = deleteAccount(trained.athlete);
        await userLocked;
        await delay(200);
        await tx.insert(schema.workouts).values({ userId: trained.athlete.id, name: "Meanwhile" });
      });
      assert.ok(deletion);
      assertStatus(await deletion, 204);
    } finally {
      setAccountDeletionSteps(accountDeletionSteps);
    }

    assert.equal(attempts, 2);
    await assertAnonymous(trained);
  });
});
