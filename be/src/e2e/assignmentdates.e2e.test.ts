import "dotenv/config";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import { todayInRome } from "../utils/romeCalendar";

type JsonObject = Record<string, unknown>;

const PASSWORD = "smoketest-password";

const requireScratchDatabase = (): void => {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const databaseName = databaseUrl ? new URL(databaseUrl).pathname.replace(/^\//, "") : "";

  if (!databaseName || databaseName === "workout_planner") {
    throw new Error("Point DATABASE_URL at a scratch database for the e2e smoke.");
  }
};

const asObject = (value: unknown): JsonObject => {
  assert.equal(typeof value, "object", `expected object, got ${typeof value}`);
  assert.ok(value !== null);
  return value as JsonObject;
};

const failMessage = (status: number, body: unknown): string =>
  `status ${status}: ${typeof body === "string" ? body : JSON.stringify(body)}`;

const api = async (
  baseUrl: string,
  method: string,
  path: string,
  options: { token?: string; mobile?: boolean; body?: unknown } = {},
): Promise<{ status: number; body: unknown }> => {
  const headers = new Headers({ Accept: "application/json" });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }
  if (options.mobile) {
    headers.set("X-Client", "mobile");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();

  return { status: response.status, body: text.length > 0 ? JSON.parse(text) : null };
};

const addDays = (isoDate: string, days: number): string => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

const onePanca = (catalogId: string | null) => ({
  name: "Panca",
  days: [{ name: "Giorno 1", exercises: [{ name: "Panca piana", catalogId }] }],
});

describe("assignment dates and catalog ids smoke", { concurrency: false }, () => {
  let server: Server | undefined;
  let closeDb: (() => Promise<void>) | undefined;
  let baseUrl = "";

  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const today = todayInRome();
  let coachToken = "";
  let athleteId = 0;
  let runningId = 0;
  let nextId = 0;

  const assignmentsOfClient = async (): Promise<JsonObject[]> => {
    const detail = await api(baseUrl, "GET", `/api/coach/clients/${athleteId}`, { token: coachToken });
    assert.equal(detail.status, 200, failMessage(detail.status, detail.body));
    return asObject(detail.body).assignments as JsonObject[];
  };

  before(async () => {
    requireScratchDatabase();

    const [{ app }, db] = await Promise.all([import("../app"), import("../db")]);

    closeDb = db.closeDb;
    server = app.listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const coach = await api(baseUrl, "POST", "/api/auth/register", {
      body: { email: `dates.coach.${suffix}@example.com`, password: PASSWORD },
    });
    assert.equal(coach.status, 201, failMessage(coach.status, coach.body));
    coachToken = String(asObject(coach.body).accessToken);

    const athlete = await api(baseUrl, "POST", "/api/auth/register", {
      mobile: true,
      body: { email: `dates.athlete.${suffix}@example.com`, password: PASSWORD },
    });
    assert.equal(athlete.status, 201, failMessage(athlete.status, athlete.body));
    const athleteToken = String(asObject(athlete.body).accessToken);
    athleteId = Number(asObject(asObject(athlete.body).user).id);

    const invite = await api(baseUrl, "GET", "/api/coach/invite-code", { token: coachToken });
    const linked = await api(baseUrl, "POST", "/api/athlete/coach/link", {
      token: athleteToken,
      mobile: true,
      body: { code: asObject(invite.body).code },
    });
    assert.equal(linked.status, 201, failMessage(linked.status, linked.body));

    const assign = async (startsAt: string, expiresAt: string): Promise<number> => {
      const assigned = await api(baseUrl, "POST", "/api/coach/assignments", {
        token: coachToken,
        body: { athleteId, startsAt, expiresAt, program: onePanca(null) },
      });
      assert.equal(assigned.status, 201, failMessage(assigned.status, assigned.body));
      return Number(asObject(asObject(assigned.body).assignment).id);
    };

    runningId = await assign(today, addDays(today, 40));
    nextId = await assign(addDays(today, 50), addDays(today, 80));
  });

  after(async () => {
    if (server) {
      const httpServer = server;
      await new Promise<void>((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
        httpServer.closeAllConnections();
      });
    }

    if (closeDb) {
      await closeDb();
    }
  });

  it("extending the running program before the next one starts leaves the next one scheduled", async () => {
    const edited = await api(baseUrl, "PATCH", `/api/coach/assignments/${runningId}`, {
      token: coachToken,
      body: { expiresAt: addDays(today, 45) },
    });
    assert.equal(edited.status, 200, failMessage(edited.status, edited.body));

    const assignments = await assignmentsOfClient();
    const next = assignments.find((row) => row.id === nextId);
    assert.equal(next?.status, "scheduled");
    assert.equal(String(next?.expiresAt).slice(0, 10), addDays(today, 80));
  });

  it("dates that reach another live program are refused with 409 and change nothing", async () => {
    const edited = await api(baseUrl, "PATCH", `/api/coach/assignments/${runningId}`, {
      token: coachToken,
      body: { expiresAt: addDays(today, 55) },
    });
    assert.equal(edited.status, 409, failMessage(edited.status, edited.body));
    assert.equal(asObject(edited.body).error, "Dates overlap another assignment");

    const assignments = await assignmentsOfClient();
    const running = assignments.find((row) => row.id === runningId);
    const next = assignments.find((row) => row.id === nextId);
    assert.equal(String(running?.expiresAt).slice(0, 10), addDays(today, 45));
    assert.equal(next?.status, "scheduled");
  });

  it("a program with an exercise outside the catalog is a 400, not a 500", async () => {
    const created = await api(baseUrl, "POST", "/api/coach/templates/program", {
      token: coachToken,
      body: onePanca("not-in-the-catalog"),
    });
    assert.equal(created.status, 400, failMessage(created.status, created.body));
    assert.equal(asObject(created.body).error, "Unknown catalog exercise");
  });

  it("a single exercise outside the catalog is a 400 too", async () => {
    const template = await api(baseUrl, "POST", "/api/coach/templates/program", {
      token: coachToken,
      body: onePanca(null),
    });
    assert.equal(template.status, 201, failMessage(template.status, template.body));
    const templateId = Number(asObject(template.body).id);

    const added = await api(baseUrl, "POST", `/api/workouts/${templateId}/exercises`, {
      token: coachToken,
      body: { name: "Squat", catalogId: "not-in-the-catalog" },
    });
    assert.equal(added.status, 400, failMessage(added.status, added.body));
    assert.equal(asObject(added.body).error, "Unknown catalog exercise");
  });
});
