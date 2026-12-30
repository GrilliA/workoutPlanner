import { expect, test, type Page } from "@playwright/test";
import {
  assignProgram,
  giveSubscription,
  newClient,
  newCoach,
  PASSWORD,
  romeDay,
  signIn,
  toast,
  type Person,
} from "./support/qa";

const DELETE_PASSWORD_LABEL = "Password per confermare l'eliminazione";

/** Counts the calls that matter here: deletions sent and accesses renewed. */
const countAccountCalls = (page: Page) => {
  const calls = { deletions: 0, renewals: 0 };
  page.on("request", (request) => {
    if (request.method() === "DELETE" && request.url().endsWith("/api/auth/account")) {
      calls.deletions += 1;
    }
    if (request.url().endsWith("/api/auth/refresh")) {
      calls.renewals += 1;
    }
  });
  return calls;
};

const EXPIRED_ACCESS = {
  status: 401,
  json: { error: "Unauthorized", code: "common.unauthorized" },
};

/** The next time the tab asks who is signed in, its access has expired. */
const expireAccessOnce = async (page: Page) => {
  let isFirstTry = true;
  await page.route("**/api/auth/me", async (route) => {
    if (isFirstTry) {
      isFirstTry = false;
      await route.fulfill(EXPIRED_ACCESS);
      return;
    }
    await route.continue();
  });
};

const openSettings = (page: Page) =>
  page.getByRole("link", { name: "Impostazioni" }).first().click();

const askToDelete = async (page: Page, password: string) => {
  await page.getByLabel(DELETE_PASSWORD_LABEL).fill(password);
  await page.getByRole("button", { name: "Elimina account" }).click();
};

const confirmDeletion = (page: Page) =>
  page.getByRole("dialog").getByRole("button", { name: "Elimina per sempre" }).click();

const fillPublicPage = async (page: Page, person: Person, password = PASSWORD) => {
  await page.goto("/delete-account");
  await page.getByLabel("Email").fill(person.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Elimina account" }).click();
};

const expectSignInRefused = async (page: Page, person: Person) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(person.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Accedi" }).click();
  await expect(page.getByText("Email o password non corretti.")).toBeVisible();
};

const expectSignedOut = async (page: Page) => {
  await page.goto("/today");
  await expect(page).toHaveURL(/\/login$/);
};

test.describe("Elimina account", () => {
  test("la coach elimina il suo account dalle impostazioni", async ({ page, request }) => {
    const coach = await newCoach(request);
    await signIn(page, coach);

    await test.step("Giulia apre Impostazioni e legge che cosa perde", async () => {
      await openSettings(page);
      await expect(page.getByText(/clienti, template, abbonamenti e pagamenti/).first()).toBeVisible();
    });

    await test.step("scrive la password, ma alla conferma ci ripensa: non succede niente", async () => {
      const calls = countAccountCalls(page);
      await askToDelete(page, PASSWORD);
      await page.getByRole("dialog").getByRole("button", { name: "Annulla" }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(calls.deletions).toBe(0);
    });

    await test.step("riprova e conferma: torna all'accesso con un messaggio", async () => {
      await askToDelete(page, PASSWORD);
      await confirmDeletion(page);
      await expect(page).toHaveURL(/\/login$/);
      await expect(toast(page, "Account eliminato")).toBeVisible();
    });

    await test.step("con quell'email non si entra più", async () => {
      await expectSignInRefused(page, coach);
    });
  });

  test("con la password sbagliata l'account resta e la richiesta parte una volta sola", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    await signIn(page, coach);
    await openSettings(page);
    const calls = countAccountCalls(page);

    await test.step("Giulia sbaglia la password e conferma", async () => {
      await askToDelete(page, "password-sbagliata");
      await confirmDeletion(page);
    });

    await test.step("legge che la password non è corretta e resta nelle impostazioni", async () => {
      await expect(page.getByText("La password attuale non è corretta.")).toBeVisible();
      await expect(page).toHaveURL(/\/settings$/);
      expect(calls).toEqual({ deletions: 1, renewals: 0 });
    });

    await test.step("ricaricando è ancora dentro", async () => {
      await page.reload();
      await expect(page.getByLabel("Nome")).toHaveValue(coach.name);
    });
  });

  test("la coach elimina l'account anche se nel frattempo l'accesso è scaduto", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    await signIn(page, coach);
    await openSettings(page);

    await test.step("il server risponde che l'accesso è scaduto", async () => {
      await expireAccessOnce(page);
    });

    await test.step("Giulia conferma: il pannello rinnova l'accesso e completa da solo", async () => {
      const calls = countAccountCalls(page);
      await askToDelete(page, PASSWORD);
      await confirmDeletion(page);
      await expect(toast(page, "Account eliminato")).toBeVisible();
      expect(calls).toEqual({ deletions: 1, renewals: 1 });
    });
  });

  test("se in un'altra scheda è entrata un'altra coach, non si elimina nessuno dei due account", async ({
    page,
    request,
  }) => {
    const giulia = await newCoach(request);
    const sara = await newCoach(request, "Sara Coach");

    await test.step("Giulia lascia aperte le sue impostazioni", async () => {
      await signIn(page, giulia);
      await openSettings(page);
      await expect(page.getByLabel("Nome")).toHaveValue(giulia.name);
    });

    await test.step("in un'altra scheda dello stesso browser Giulia esce ed entra Sara", async () => {
      const otherTab = await page.context().newPage();
      await otherTab.goto("/settings");
      await otherTab.getByRole("button", { name: "Esci dall'account" }).click();
      await expect(otherTab).toHaveURL(/\/login$/);
      await signIn(otherTab, sara);
    });

    await test.step("nella prima scheda l'accesso scade e Giulia conferma l'eliminazione", async () => {
      await expireAccessOnce(page);
      const calls = countAccountCalls(page);
      await askToDelete(page, PASSWORD);
      await confirmDeletion(page);
      await expect(page.getByRole("alert")).toContainText(sara.email);
      await expect(page.getByRole("alert")).toContainText("Non è stato eliminato niente");
      expect(calls).toEqual({ deletions: 0, renewals: 1 });
    });

    await test.step("tutti e due gli account ci sono ancora", async () => {
      for (const coach of [giulia, sara]) {
        const response = await request.post("/api/auth/login", {
          data: { email: coach.email, password: PASSWORD },
        });
        expect(response.status()).toBe(200);
      }
    });
  });

  test("se l'accesso scade proprio durante l'eliminazione, la richiesta non si ripete da sola", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    await signIn(page, coach);
    await openSettings(page);

    await test.step("il server rifiuta l'eliminazione perché l'accesso è scaduto", async () => {
      await page.route("**/api/auth/account", (route) => route.fulfill(EXPIRED_ACCESS));
    });

    await test.step("Giulia conferma e legge che deve accedere di nuovo", async () => {
      const calls = countAccountCalls(page);
      await askToDelete(page, PASSWORD);
      await confirmDeletion(page);
      await expect(page.getByRole("alert")).toHaveText("Sessione scaduta. Accedi di nuovo.");
      expect(calls).toEqual({ deletions: 1, renewals: 0 });
    });
  });

  test("un atleta elimina l'account dalla pagina pubblica, senza l'app", async ({ page, request }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);

    await test.step("Marco apre la pagina, scrive email e password e conferma", async () => {
      await fillPublicPage(page, client);
      await confirmDeletion(page);
    });

    await test.step("legge che l'account è eliminato", async () => {
      await expect(page.getByRole("heading", { name: "Account eliminato" })).toBeFocused();
    });

    await test.step("nel browser non resta nessun accesso aperto e l'email non entra più", async () => {
      await expectSignedOut(page);
      await expectSignInRefused(page, client);
    });
  });

  test("se l'eliminazione non riesce, la pagina pubblica non lascia l'accesso aperto", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);

    await test.step("il server si guasta proprio durante l'eliminazione", async () => {
      await page.route("**/api/auth/account", (route) =>
        route.fulfill({ status: 500, json: { error: "Internal server error" } }),
      );
    });

    await test.step("Giulia conferma e legge che qualcosa è andato storto", async () => {
      await fillPublicPage(page, coach);
      await confirmDeletion(page);
      await expect(page.getByRole("alert")).toHaveText("Errore del server. Riprova.");
    });

    await test.step("il browser non la tiene dentro, e l'account c'è ancora", async () => {
      await expectSignedOut(page);
      await signIn(page, coach);
    });
  });

  test("la coach non vede dati strani di un cliente che ha eliminato l'account", async ({
    page,
    request,
  }) => {
    const coach = await newCoach(request);
    const client = await newClient(request, coach);
    await assignProgram(request, coach, client, {
      name: "Forza base",
      startsAt: romeDay(0),
      expiresAt: romeDay(30),
    });
    await giveSubscription(request, coach, client);

    await test.step("Marco, che ha un abbonamento, elimina il suo account", async () => {
      await fillPublicPage(page, client);
      await confirmDeletion(page);
      await expect(page.getByRole("heading", { name: "Account eliminato" })).toBeVisible();
    });

    await test.step("Giulia entra e in nessuna pagina trova Marco o un indirizzo finto", async () => {
      await signIn(page, coach);
      for (const path of ["/today", "/clients", "/assignments", "/analytics", "/business"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await page.waitForLoadState("networkidle");
        await expect(page.getByText("deleted:")).toHaveCount(0);
        await expect(page.getByText(client.name)).toHaveCount(0);
      }
    });
  });
});
