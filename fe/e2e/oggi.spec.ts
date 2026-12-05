import { expect, test } from "@playwright/test";
import { assignProgram, newClient, newCoach, romeDay, signIn } from "./support/qa";

test.describe("Oggi", () => {
  test("«Gestito» toglie il cliente dalla lista e «Annulla» lo rimette al suo posto", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach, "Luca Neri");
    await assignProgram(request, coach, client, { name: "Ipertrofia", startsAt: romeDay(0), expiresAt: romeDay(3) });

    await signIn(page, coach);
    const inbox = page.getByRole("region", { name: "Da gestire" });

    await test.step("Giulia vede Luca tra i clienti da gestire: la sua scheda scade fra 3 giorni", async () => {
      await expect(inbox.getByRole("button", { name: "Gestito: Luca Neri" })).toBeVisible();
    });

    await test.step("lo segna come gestito: Luca sparisce dalla lista", async () => {
      await inbox.getByRole("button", { name: "Gestito: Luca Neri" }).click();
      await expect(inbox.getByRole("button", { name: "Gestito: Luca Neri" })).toBeHidden();
      await expect(page.getByText("Gestito: Luca Neri", { exact: true })).toBeVisible();
    });

    await test.step("ci ripensa e preme «Annulla»: Luca torna nella lista", async () => {
      await page.getByRole("button", { name: "Annulla Gestito per Luca Neri" }).click();
      await expect(inbox.getByRole("button", { name: "Gestito: Luca Neri" })).toBeVisible();
    });

    await test.step("ricaricando, Luca è ancora da gestire: l'annullamento è stato salvato", async () => {
      await page.reload();
      await expect(inbox.getByRole("button", { name: "Gestito: Luca Neri" })).toBeVisible();
    });
  });
});
