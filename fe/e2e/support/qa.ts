import { expect, type APIRequestContext, type Page } from "@playwright/test";

/**
 * What a test needs before it starts: people and data, created through the API like the
 * apps would. Everything the test then checks is done in the browser, as the coach does it.
 */

export const PASSWORD = "qa-password-123";

export type Person = { id: number; email: string; name: string; token: string };

const uniqueEmail = (who: string) =>
  `${who}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@qa.test`;

const json = async <T>(response: Awaited<ReturnType<APIRequestContext["post"]>>): Promise<T> => {
  expect(response.ok(), `${response.url()} → ${response.status()} ${await response.text()}`).toBe(true);
  return (await response.json()) as T;
};

/** A coach signs up from the web panel. */
export async function newCoach(request: APIRequestContext, name = "Giulia Coach"): Promise<Person> {
  const email = uniqueEmail("coach");
  const body = await json<{ user: { id: number }; accessToken: string }>(
    await request.post("/api/auth/register", { data: { email, password: PASSWORD, name } }),
  );
  return { id: body.user.id, email, name, token: body.accessToken };
}

/** An athlete signs up from the app and links to the coach with the invite code. */
export async function newClient(
  request: APIRequestContext,
  coach: Person,
  name = "Marco Rossi",
): Promise<Person> {
  const email = uniqueEmail("atleta");
  const mobile = { "X-Client": "mobile" };
  const athlete = await json<{ user: { id: number }; accessToken: string }>(
    await request.post("/api/auth/register", {
      headers: mobile,
      data: { email, password: PASSWORD, name },
    }),
  );
  const invite = await json<{ code: string }>(
    await request.get("/api/coach/invite-code", { headers: { Authorization: `Bearer ${coach.token}` } }),
  );
  await json(
    await request.post("/api/athlete/coach/link", {
      headers: { ...mobile, Authorization: `Bearer ${athlete.accessToken}` },
      data: { code: invite.code },
    }),
  );
  return { id: athlete.user.id, email, name, token: athlete.accessToken };
}

/** The coach assigns a one-day program to the client. */
export async function assignProgram(
  request: APIRequestContext,
  coach: Person,
  client: Person,
  program: { name: string; startsAt: string; expiresAt: string },
): Promise<void> {
  await json(
    await request.post("/api/coach/assignments", {
      headers: { Authorization: `Bearer ${coach.token}` },
      data: {
        athleteId: client.id,
        startsAt: program.startsAt,
        expiresAt: program.expiresAt,
        program: {
          name: program.name,
          days: [{ name: "Giorno 1", exercises: [{ name: "Panca piana" }] }],
        },
      },
    }),
  );
}

/** The coach creates a monthly offer and starts the client's subscription on it today. */
export async function giveSubscription(
  request: APIRequestContext,
  coach: Person,
  client: Person,
): Promise<void> {
  const headers = { Authorization: `Bearer ${coach.token}` };
  const offer = await json<{ id: number }>(
    await request.post("/api/coach/offers", {
      headers,
      data: { name: "Coaching mensile", priceCents: 8000, periodUnit: "month", periodCount: 1 },
    }),
  );
  await json(
    await request.put(`/api/coach/clients/${client.id}/subscription`, {
      headers,
      data: { offerId: offer.id, startedOn: romeDay(0) },
    }),
  );
}

/** Today in Rome plus some days, as YYYY-MM-DD. */
export function romeDay(daysFromToday = 0): string {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + daysFromToday));
  return date.toISOString().slice(0, 10);
}

/** The coach opens the panel and signs in with email and password. */
export async function signIn(page: Page, coach: Person): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(coach.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Accedi" }).click();
  await expect(page).toHaveURL(/\/today$/);
}

/** A message the panel shows in the corner ("Date aggiornate", "Revoca fallita"…). */
export const toast = (page: Page, text: string | RegExp) =>
  page.getByRole("status").or(page.getByRole("alert")).filter({ hasText: text });
