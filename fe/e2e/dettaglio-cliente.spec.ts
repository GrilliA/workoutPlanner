import { expect, test, type Page } from "@playwright/test";
import { assignProgram, giveSubscription, newClient, newCoach, romeDay, signIn, toast } from "./support/qa";

/** The card of one assigned program on the client page, found by its title. */
const programCard = (page: Page, name: string) =>
  page.locator(".coach-card").filter({ has: page.getByRole("heading", { name }) });

test.describe("Dettaglio cliente", () => {
  test("salvare le date di una scheda non annulla il salvataggio appena partito su un'altra", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);
    // A is running, B starts after it, so both cards have editable dates.
    await assignProgram(request, coach, client, { name: "Forza A", startsAt: romeDay(0), expiresAt: romeDay(40) });
    await assignProgram(request, coach, client, { name: "Forza B", startsAt: romeDay(50), expiresAt: romeDay(80) });

    await signIn(page, coach);

    await test.step("Giulia apre la scheda di Marco dalla lista clienti", async () => {
      await page.getByRole("link", { name: "Clienti" }).first().click();
      await page.getByRole("link", { name: /Marco Rossi/ }).click();
      await expect(page.getByRole("heading", { name: "Marco Rossi", level: 1 })).toBeVisible();
    });

    await test.step("la connessione è lenta: ogni salvataggio impiega quasi un secondo", async () => {
      await page.route("**/api/coach/assignments/*", async (route) => {
        await new Promise((done) => setTimeout(done, 800));
        await route.continue();
      });
    });

    await test.step("allunga «Forza A» di cinque giorni e preme «Salva date»", async () => {
      await programCard(page, "Forza A").getByLabel("Fine").fill(romeDay(45));
      await programCard(page, "Forza A").getByRole("button", { name: "Salva date" }).click();
    });

    await test.step("mentre A si sta ancora salvando, cambia anche «Forza B» e salva", async () => {
      await programCard(page, "Forza B").getByLabel("Fine").fill(romeDay(90));
      await programCard(page, "Forza B").getByRole("button", { name: "Salva date" }).click();
    });

    await test.step("vede «Date aggiornate»", async () => {
      await expect(toast(page, "Date aggiornate").first()).toBeVisible();
    });

    await test.step("ricaricando, la nuova fine di «Forza A» è salvata: il secondo clic non l'ha cancellata", async () => {
      await page.unrouteAll();
      await page.reload();
      await expect(programCard(page, "Forza A").getByLabel("Fine")).toHaveValue(romeDay(45));
    });
  });

  test("allungare la scheda in corso non revoca quella programmata dopo", async ({ page, request }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);
    await assignProgram(request, coach, client, { name: "Forza A", startsAt: romeDay(0), expiresAt: romeDay(40) });
    await assignProgram(request, coach, client, { name: "Forza B", startsAt: romeDay(50), expiresAt: romeDay(80) });
    await signIn(page, coach);
    await page.goto(`/clients/${client.id}`);

    await test.step("Giulia allunga «Forza A» di cinque giorni, ancora prima dell'inizio di B", async () => {
      await programCard(page, "Forza A").getByLabel("Fine").fill(romeDay(45));
      await programCard(page, "Forza A").getByRole("button", { name: "Salva date" }).click();
      await expect(toast(page, "Date aggiornate")).toBeVisible();
    });

    await test.step("ricaricando, «Forza B» è ancora programmata e modificabile", async () => {
      await page.reload();
      await expect(programCard(page, "Forza B").getByText("Programmata")).toBeVisible();
      await expect(programCard(page, "Forza B").getByLabel("Fine")).toHaveValue(romeDay(80));
    });

    await test.step("prova ad allungare A fin dentro le date di B: il pannello glielo spiega", async () => {
      await programCard(page, "Forza A").getByLabel("Fine").fill(romeDay(55));
      await programCard(page, "Forza A").getByRole("button", { name: "Salva date" }).click();
      await expect(toast(page, "Le date si sovrappongono a un'altra scheda del cliente")).toBeVisible();
    });

    await test.step("ricaricando, nessuna delle due schede è cambiata", async () => {
      await page.reload();
      await expect(programCard(page, "Forza A").getByLabel("Fine")).toHaveValue(romeDay(45));
      await expect(programCard(page, "Forza B").getByText("Programmata")).toBeVisible();
    });
  });

  test("scollegare un cliente chiede conferma e si può annullare", async ({ page, request }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach, "Sara Verdi");
    await signIn(page, coach);
    await page.goto(`/clients/${client.id}`);

    await test.step("Giulia preme «Scollega cliente» e il pannello le chiede conferma", async () => {
      await page.getByRole("button", { name: "Scollega cliente" }).click();
      await expect(page.getByRole("dialog", { name: "Scollegare il cliente?" })).toBeVisible();
    });

    await test.step("ci ripensa e annulla: Sara resta sua cliente", async () => {
      await page.getByRole("dialog").getByRole("button", { name: "Annulla" }).click();
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByRole("heading", { name: "Sara Verdi", level: 1 })).toBeVisible();
    });

    await test.step("riprova e questa volta conferma", async () => {
      await page.getByRole("button", { name: "Scollega cliente" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Scollega" }).click();
    });

    await test.step("torna alla lista clienti e Sara non c'è più", async () => {
      await expect(page).toHaveURL(/\/clients$/);
      await expect(toast(page, "Cliente scollegato")).toBeVisible();
      await expect(page.getByRole("link", { name: /Sara Verdi/ })).toHaveCount(0);
    });
  });

  test("la tab Abbonamento è allineata al resto della pagina", async ({ page, request }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);
    await giveSubscription(request, coach, client);
    await signIn(page, coach);

    await test.step("Giulia apre la tab «Abbonamento» di Marco, che ha un abbonamento mensile", async () => {
      await page.goto(`/clients/${client.id}`);
      await page.getByRole("link", { name: "Abbonamento" }).click();
      await expect(page.getByRole("region", { name: "Abbonamento", exact: true })).toBeVisible();
    });

    await test.step("il riquadro parte dallo stesso margine delle tab, senza un rientro in più", async () => {
      const tabs = await page.getByRole("navigation", { name: "Sezioni cliente" }).boundingBox();
      const card = await page.getByRole("region", { name: "Abbonamento", exact: true }).boundingBox();
      expect(tabs).not.toBeNull();
      expect(card).not.toBeNull();
      expect(Math.abs((card?.x ?? 0) - (tabs?.x ?? 0))).toBeLessThan(2);
    });
  });

  test("«Ultima sessione» mostra il giorno di Roma anche per un allenamento dopo mezzanotte", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);
    await signIn(page, coach);

    await test.step("Marco ha finito un allenamento il 5 dicembre a mezzanotte e mezza, ora di Roma", async () => {
      await page.route("**/api/coach/analytics/clients/*", async (route) => {
        const response = await route.fetch();
        const body = await response.json();
        body.analytics.recentSessions = [
          {
            sessionId: 1,
            workoutId: 1,
            workoutName: "Forza A",
            // 00:30 in Rome is still 4 December in UTC.
            completedAt: "2026-12-04T23:30:00.000Z",
            durationMin: 55,
            volumeKg: 4200,
          },
        ];
        await route.fulfill({ response, json: body });
      });
    });

    await test.step("Giulia apre la scheda di Marco e legge «Ultima sessione»", async () => {
      await page.goto(`/clients/${client.id}`);
      const lastSession = page.getByText("Ultima sessione", { exact: true }).locator("..");
      await expect(lastSession).toContainText("5 dic 2026");
    });
  });
});
