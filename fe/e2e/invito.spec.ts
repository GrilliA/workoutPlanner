import { expect, test } from "@playwright/test";
import { newCoach, signIn } from "./support/qa";

test.describe("Invita cliente", () => {
  test("il coach copia il codice invito e il pulsante torna normale dopo un attimo", async ({
    page,
    context,
    request,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const coach = await newCoach(request);
    await signIn(page, coach);

    await test.step("Giulia apre «Invita cliente» e vede il suo codice", async () => {
      await page.goto("/clients/new");
      await expect(page.getByRole("button", { name: "Copia codice" })).toBeVisible();
    });

    await test.step("preme «Copia codice»: il pulsante dice «Copiato»", async () => {
      await page.getByRole("button", { name: "Copia codice" }).click();
      await expect(page.getByRole("button", { name: "Copiato" })).toBeVisible();
    });

    await test.step("il codice è davvero negli appunti", async () => {
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toMatch(/^[A-Z0-9]{8}$/);
    });

    await test.step("dopo un paio di secondi il pulsante torna «Copia codice»", async () => {
      await expect(page.getByRole("button", { name: "Copia codice" })).toBeVisible({ timeout: 4_000 });
    });

    await test.step("copia due volte di fila: «Copiato» resta per due secondi dall'ultima copia", async () => {
      await page.getByRole("button", { name: "Copia codice" }).click();
      await page.waitForTimeout(1_500);
      await page.getByRole("button", { name: "Copiato" }).click();
      await page.waitForTimeout(1_000);
      await expect(page.getByRole("button", { name: "Copiato" })).toBeVisible();
    });
  });
});
