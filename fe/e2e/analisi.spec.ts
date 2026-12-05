import { expect, test } from "@playwright/test";
import { newClient, newCoach, signIn } from "./support/qa";

test.describe("Analisi", () => {
  test("se il cambio di periodo non riesce, il filtro torna sul periodo dei numeri mostrati", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    await newClient(request, coach);
    await signIn(page, coach);

    await test.step("Giulia apre Analisi: i numeri sono delle ultime 4 settimane", async () => {
      await page.getByRole("link", { name: "Analisi" }).first().click();
      await expect(page.getByText("ultime 4 settimane").first()).toBeVisible();
      await expect(page.getByRole("tab", { name: "4 settimane" })).toHaveAttribute("aria-selected", "true");
    });

    await test.step("il server non riesce a calcolare le 12 settimane", async () => {
      await page.route(
        (url) => url.pathname.endsWith("/api/coach/analytics/overview") && url.searchParams.get("range") === "12w",
        (route) => route.fulfill({ status: 500, json: { error: "Internal server error" } }),
      );
    });

    await test.step("sceglie «12 settimane»: compare un avviso di errore", async () => {
      await page.getByRole("tab", { name: "12 settimane" }).click();
      await expect(page.getByRole("alert")).toBeVisible();
    });

    await test.step("il filtro torna su «4 settimane», come i numeri ancora sullo schermo", async () => {
      await expect(page.getByRole("tab", { name: "4 settimane" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("tab", { name: "12 settimane" })).toHaveAttribute("aria-selected", "false");
      await expect(page.getByText("ultime 4 settimane").first()).toBeVisible();
    });
  });
});
