import { expect, test } from "@playwright/test";
import { newClient, newCoach, romeDay, signIn } from "./support/qa";

const SCHEDA_TXT = `# Forza base
## Giorno 1: Spinta
### Panca piana
10@90 10@90 8@90
## Giorno 2: Gambe
### Squat
8@120 8@120 8@120`;

test.describe("Nuova assegnazione", () => {
  test("il coach incolla una scheda in TXT, la rinomina e la assegna senza perderla", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach, "Anna Gialli");
    await signIn(page, coach);

    await test.step("Giulia apre «Assegna scheda» per Anna", async () => {
      await page.goto(`/assignments/new?athleteId=${client.id}`);
      await expect(page.getByRole("heading", { name: "Assegna scheda", level: 1 })).toBeVisible();
    });

    await test.step("incolla una scheda di due giorni scritta in TXT e la usa", async () => {
      await page.getByPlaceholder("Incolla qui la scheda…").fill(SCHEDA_TXT);
      await page.getByRole("button", { name: "Usa questo TXT" }).click();
      await expect(page.getByLabel("Nome scheda")).toHaveValue("Forza base");
      await expect(page.getByText(/TXT pronto: 2 giorni/)).toBeVisible();
    });

    await test.step("cambia il nome in «Forza base — Anna»: la scheda incollata resta pronta", async () => {
      await page.getByLabel("Nome scheda").fill("Forza base — Anna");
      await expect(page.getByText(/TXT pronto: 2 giorni/)).toBeVisible();
    });

    await test.step("sceglie le date e preme «Assegna e modifica»", async () => {
      await page.getByLabel("Data inizio").fill(romeDay(1));
      await page.getByLabel("Data scadenza").fill(romeDay(29));
      await page.getByRole("button", { name: "Assegna e modifica" }).click();
    });

    await test.step("si apre la scheda assegnata, con il nome nuovo e i due giorni del TXT", async () => {
      await expect(page).toHaveURL(/\/clients\/\d+\/programs\/\d+\/edit$/);
      await expect(page.getByRole("textbox", { name: "Nome scheda" })).toHaveValue("Forza base — Anna");
      await expect(page.getByText("Spinta").first()).toBeVisible();
      await expect(page.getByText("Gambe").first()).toBeVisible();
    });
  });
});
