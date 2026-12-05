import { expect, test } from "@playwright/test";
import { newCoach, signIn, toast } from "./support/qa";

test.describe("Accesso al pannello", () => {
  test("il coach esce anche quando il server non risponde", async ({ page, request }) => {
    const coach = await newCoach(request);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await test.step("Giulia entra nel pannello con email e password", async () => {
      await signIn(page, coach);
    });

    await test.step("il server smette di rispondere proprio quando lei esce", async () => {
      await page.route("**/api/auth/logout", (route) => route.abort("connectionrefused"));
    });

    await test.step("da Impostazioni preme «Esci dall'account»", async () => {
      await page.getByRole("link", { name: "Impostazioni" }).first().click();
      await page.getByRole("button", { name: "Esci dall'account" }).click();
    });

    await test.step("torna comunque alla pagina di accesso, senza restare bloccata", async () => {
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("button", { name: "Accedi" })).toBeVisible();
    });

    await test.step("e la pagina non ha registrato errori nascosti", async () => {
      expect(pageErrors).toEqual([]);
    });
  });

  test("il coach salva il profilo anche se nel frattempo l'accesso è scaduto", async ({ page, request }) => {
    const coach = await newCoach(request);
    await signIn(page, coach);

    await test.step("Giulia apre Impostazioni e cambia il suo nome", async () => {
      await page.getByRole("link", { name: "Impostazioni" }).first().click();
      await page.getByLabel("Nome").fill("Giulia Bianchi");
    });

    await test.step("al primo salvataggio il server risponde che l'accesso è scaduto", async () => {
      let isFirstTry = true;
      await page.route("**/api/auth/me", async (route) => {
        if (route.request().method() === "PATCH" && isFirstTry) {
          isFirstTry = false;
          await route.fulfill({ status: 401, json: { error: "Token expired" } });
          return;
        }
        await route.continue();
      });
    });

    await test.step("preme «Salva profilo»: il pannello rinnova l'accesso e riprova da solo", async () => {
      const refresh = page.waitForRequest("**/api/auth/refresh");
      await page.getByRole("button", { name: "Salva profilo" }).click();
      await refresh;
      await expect(toast(page, "Profilo aggiornato")).toBeVisible();
      await expect(toast(page, "Sessione scaduta")).toHaveCount(0);
    });

    await test.step("ricaricando, il nome nuovo è quello salvato", async () => {
      await page.unrouteAll();
      await page.reload();
      await expect(page.getByLabel("Nome")).toHaveValue("Giulia Bianchi");
    });
  });
});
