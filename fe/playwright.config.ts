import { defineConfig, devices } from "@playwright/test";

/**
 * QA of the coach panel in a real browser, against the real API and a scratch Postgres.
 *
 *   cd fe && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qa_scratch npm run qa
 *
 * Playwright migrates and seeds that database, then starts the API (port 3005, where the Vite
 * proxy points) and the Vite dev server.
 * Every test creates its own coach and clients, so tests do not depend on each other.
 */

const databaseUrl = process.env.DATABASE_URL ?? "";
const databaseName = databaseUrl.split("/").pop() ?? "";

const WEB_PORT = 5273;

if (databaseUrl === "" || databaseName === "workout_planner") {
  throw new Error(
    "QA needs DATABASE_URL pointing at a scratch database (never workout_planner): it writes test users.",
  );
}

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  reporter: [["list"]],
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    locale: "it-IT",
    timezoneId: "Europe/Rome",
    trace: "retain-on-failure",
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Migrations and the exercise catalog first (the TXT parser links exercises to it).
      command: "npm run db:migrate && npm run db:seed-catalog && npx tsx src/index.ts",
      cwd: "../be",
      url: "http://localhost:3005/",
      timeout: 120_000,
      reuseExistingServer: true,
      env: {
        DATABASE_URL: databaseUrl,
        JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? "qa-secret",
        JWT_ACCESS_EXPIRES: "15m",
        PORT: "3005",
        // The refresh cookie is only used by allowed origins: the QA dev server runs on its own port.
        CORS_ORIGINS: `http://localhost:${WEB_PORT}`,
      },
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}/`,
      reuseExistingServer: true,
    },
  ],
});
