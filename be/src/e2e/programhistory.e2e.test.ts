import "dotenv/config";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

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
  options: { token?: string; body?: unknown } = {},
): Promise<{ status: number; body: unknown }> => {
  const headers = new Headers({ Accept: "application/json", "X-Client": "mobile" });

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const text = await response.text();

  return { status: response.status, body: text.length > 0 ? JSON.parse(text) : null };
};

type ProgramExercise = { id?: number; name: string };

/** Editing a program must never change what the athlete already did. */
describe("program edits keep the history", { concurrency: false }, () => {
  let server: Server | undefined;
  let closeDb: (() => Promise<void>) | undefined;
  let baseUrl = "";

  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let token = "";
  let workoutId = 0;
  let dayId = 0;
  let sessionId = 0;
  let idByName = new Map<string, number>();

  const request = async (
    method: string,
    path: string,
    expectedStatus: number,
    body?: unknown,
  ): Promise<unknown> => {
    const response = await api(baseUrl, method, path, { token, body });
    assert.equal(response.status, expectedStatus, failMessage(response.status, response.body));
    return response.body;
  };

  const programBody = (exercises: ProgramExercise[], day: { id?: number; name: string }) => ({
    name: "Storico",
    days: [
      {
        ...day,
        sortOrder: 0,
        weekdays: [0, 3],
        exercises: exercises.map((exercise) => ({
          ...exercise,
          setPrescriptions: [{ setNumber: 1, reps: 5, restSec: 90 }],
        })),
      },
    ],
  });

  const saveExercises = (exercises: ProgramExercise[]) =>
    request(
      "PUT",
      `/api/workouts/${workoutId}/program`,
      200,
      programBody(exercises, { id: dayId, name: "Tutto" }),
    );

  const listNames = async (path: string): Promise<string[]> =>
    ((await request("GET", path, 200)) as JsonObject[]).map((row) => String(row.name));

  const programNames = () => listNames(`/api/workouts/${workoutId}/days/${dayId}/exercises`);
  const sessionNames = () => listNames(`/api/sessions/${sessionId}/exercises`);

  const loggedWeights = async (): Promise<Map<number, number>> => {
    const session = asObject(await request("GET", `/api/sessions/${sessionId}`, 200));
    const sets = session.sets as JsonObject[];
    return new Map(sets.map((set) => [Number(set.exerciseId), Number(set.weightKg)]));
  };

  const existing = (name: string): ProgramExercise => ({ id: idByName.get(name), name });

  before(async () => {
    requireScratchDatabase();

    const [{ app }, db] = await Promise.all([import("../app"), import("../db")]);

    closeDb = db.closeDb;
    server = app.listen(0);
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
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

  it("an athlete trains on a program of three exercises", async () => {
    const registered = await api(baseUrl, "POST", "/api/auth/register", {
      body: { email: `history.athlete.${suffix}@example.com`, password: PASSWORD },
    });
    assert.equal(registered.status, 201, failMessage(registered.status, registered.body));
    token = String(asObject(registered.body).accessToken);

    const names = ["Panca", "Squat", "Stacco"];
    const created = asObject(
      await request(
        "POST",
        "/api/workouts/program",
        201,
        programBody(names.map((name) => ({ name })), { name: "Tutto" }),
      ),
    );
    workoutId = Number(created.id);

    const detail = asObject(await request("GET", `/api/workouts/${workoutId}`, 200));
    dayId = Number((detail.days as JsonObject[])[0]?.id);

    const exercises = (await request(
      "GET",
      `/api/workouts/${workoutId}/days/${dayId}/exercises`,
      200,
    )) as JsonObject[];
    idByName = new Map(exercises.map((row) => [String(row.name), Number(row.id)]));

    const session = asObject(
      await request("POST", `/api/workouts/${workoutId}/sessions`, 201, { workoutDayId: dayId }),
    );
    sessionId = Number(session.id);

    await request("PATCH", `/api/sessions/${sessionId}`, 200, {
      status: "completed",
      completedAt: new Date().toISOString(),
      sets: names.map((name, index) => ({
        exerciseId: idByName.get(name),
        setNumber: 1,
        reps: 5,
        weightKg: 100 + index,
        rir: null,
        tutSec: null,
        loggedAt: new Date().toISOString(),
      })),
    });
  });

  it("keeps the order of the exercises at every save", async () => {
    const orders = [
      ["Stacco", "Panca", "Squat"],
      ["Squat", "Stacco", "Panca"],
      ["Panca", "Squat", "Stacco"],
    ];

    for (let round = 0; round < 20; round += 1) {
      const order = orders[round % orders.length] ?? [];
      await saveExercises(order.map(existing));
      assert.deepEqual(await programNames(), order);
    }
  });

  it("gives a replaced exercise a new history and leaves the old sets where they were", async () => {
    await saveExercises([
      { id: idByName.get("Panca"), name: "Curl" },
      existing("Squat"),
      existing("Stacco"),
    ]);

    assert.deepEqual(await programNames(), ["Curl", "Squat", "Stacco"]);
    assert.deepEqual((await sessionNames()).sort(), ["Panca", "Squat", "Stacco"]);
    assert.equal((await loggedWeights()).get(Number(idByName.get("Panca"))), 100);
  });

  it("keeps the sets of an exercise taken out of the program", async () => {
    await saveExercises([existing("Squat")]);

    assert.deepEqual(await programNames(), ["Squat"]);
    assert.deepEqual((await sessionNames()).sort(), ["Panca", "Squat", "Stacco"]);
    assert.equal((await loggedWeights()).size, 3);

    const workouts = (await request("GET", "/api/workouts", 200)) as JsonObject[];
    const workout = workouts.find((row) => Number(row.id) === workoutId);
    assert.equal(Number(workout?.exerciseCount), 1);
  });

  it("puts a removed exercise back with its own history", async () => {
    await saveExercises([existing("Squat"), existing("Stacco")]);
    assert.deepEqual(await programNames(), ["Squat", "Stacco"]);

    const rows = (await request(
      "GET",
      `/api/workouts/${workoutId}/days/${dayId}/exercises`,
      200,
    )) as JsonObject[];
    assert.equal(Number(rows[1]?.id), idByName.get("Stacco"));
  });

  it("accepts the same save twice, when the first answer was lost", async () => {
    const save = [{ id: idByName.get("Stacco"), name: "Affondi" }, existing("Squat")];
    await saveExercises(save);
    await saveExercises(save);
    assert.deepEqual(await programNames(), ["Affondi", "Squat"]);
    assert.equal((await loggedWeights()).size, 3);
  });

  it("follows the same rule when one exercise is edited or deleted alone", async () => {
    const body = { name: "Hack squat", setPrescriptions: [{ setNumber: 1, reps: 5, restSec: 90 }] };
    const squatId = Number(idByName.get("Squat"));
    const replaced = asObject(await request("PATCH", `/api/exercises/${squatId}`, 200, body));
    assert.notEqual(Number(replaced.id), squatId);
    assert.deepEqual(await programNames(), ["Affondi", "Hack squat"]);

    await request("DELETE", `/api/exercises/${Number(replaced.id)}`, 204);
    assert.deepEqual(await programNames(), ["Affondi"]);
    assert.equal((await loggedWeights()).size, 3);
    assert.deepEqual((await sessionNames()).sort(), ["Panca", "Squat", "Stacco"]);
  });

  it("does not show a session to another user", async () => {
    const other = await api(baseUrl, "POST", "/api/auth/register", {
      body: { email: `history.other.${suffix}@example.com`, password: PASSWORD },
    });
    const otherToken = String(asObject(other.body).accessToken);
    const response = await api(baseUrl, "GET", `/api/sessions/${sessionId}/exercises`, {
      token: otherToken,
    });
    assert.equal(response.status, 404);
  });

  it("keeps the past session when the whole program is written again", async () => {
    await request(
      "PUT",
      `/api/workouts/${workoutId}/program`,
      200,
      programBody([{ name: "Trazioni" }], { name: "Nuovo" }),
    );

    const days = (await request("GET", `/api/workouts/${workoutId}/days`, 200)) as JsonObject[];
    assert.deepEqual(days.map((day) => day.name), ["Nuovo"]);
    assert.deepEqual(days[0]?.weekdays, [0, 3]);
    assert.equal((await loggedWeights()).size, 3);
    assert.deepEqual((await sessionNames()).sort(), ["Panca", "Squat", "Stacco"]);

    const session = asObject(await request("GET", `/api/sessions/${sessionId}`, 200));
    assert.equal(Number(session.workoutDayId), dayId);
    await request("POST", `/api/workouts/${workoutId}/sessions`, 400, { workoutDayId: dayId });
  });

  it("accepts the close of a session whose exercise was removed meanwhile", async () => {
    const days = (await request("GET", `/api/workouts/${workoutId}/days`, 200)) as JsonObject[];
    dayId = Number(days[0]?.id);
    const session = asObject(
      await request("POST", `/api/workouts/${workoutId}/sessions`, 201, { workoutDayId: dayId }),
    );
    const [removed] = (await request(
      "GET",
      `/api/sessions/${Number(session.id)}/exercises`,
      200,
    )) as JsonObject[];

    await saveExercises([{ name: "Rematore" }]);

    await request("PATCH", `/api/sessions/${Number(session.id)}`, 200, {
      status: "completed",
      completedAt: new Date().toISOString(),
      sets: [
        {
          exerciseId: Number(removed?.id),
          setNumber: 1,
          reps: 8,
          weightKg: 20,
          rir: null,
          tutSec: null,
          loggedAt: new Date().toISOString(),
        },
      ],
    });
  });
});
