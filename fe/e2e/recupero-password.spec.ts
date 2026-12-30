import { expect, test, type Page } from "@playwright/test";
import { newCoach, signIn } from "./support/qa";

const SENT_MESSAGE =
  "Se l'indirizzo è registrato, riceverai un'email con il link. Il link vale per poco tempo.";
const NEW_PASSWORD = "nuova-password-456";

/** The token travels only in the email and the database keeps its hash: tests that need a valid one fake the answer. */
const FAKE_TOKEN = "token-di-prova";

const newPasswordField = (page: Page) => page.getByLabel(/^Nuova password/);
const confirmPasswordField = (page: Page) => page.getByLabel(/^Conferma nuova password/);
const savePasswordButton = (page: Page) => page.getByRole("button", { name: "Aggiorna password" });
const sendLinkButton = (page: Page) => page.getByRole("button", { name: "Invia il link" });

async function fillNewPassword(page: Page, password: string, confirmation = password) {
  await newPasswordField(page).fill(password);
  await confirmPasswordField(page).fill(confirmation);
}

test.describe("Recupero della password", () => {
  test("il coach chiede il link partendo dalla pagina di accesso", async ({ page, request }) => {
    const coach = await newCoach(request);

    await test.step("Giulia non ricorda la password e preme «Password dimenticata?»", async () => {
      await page.goto("/login");
      await page.getByRole("link", { name: "Password dimenticata?" }).click();
      await expect(page).toHaveURL(/\/forgot-password$/);
    });

    await test.step("scrive la sua email e chiede il link", async () => {
      await page.getByLabel("Email").fill(coach.email);
      await sendLinkButton(page).click();
    });

    await test.step("legge che il link arriva per email e vale per poco tempo", async () => {
      await expect(page.getByText(SENT_MESSAGE)).toBeVisible();
    });

    await test.step("da lì torna alla pagina di accesso", async () => {
      await page.getByRole("link", { name: "Torna all'accesso" }).click();
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test("chi scrive un'email non registrata legge lo stesso messaggio", async ({ page }) => {
    await test.step("una persona senza account chiede il link", async () => {
      await page.goto("/forgot-password");
      await page.getByLabel("Email").fill(`nessuno-${Date.now()}@qa.test`);
      await sendLinkButton(page).click();
    });

    await test.step("il messaggio non rivela che l'account non esiste", async () => {
      await expect(page.getByText(SENT_MESSAGE)).toBeVisible();
    });
  });

  test("con la rete lenta la richiesta del link parte una volta sola", async ({ page }) => {
    let requestCount = 0;
    let answerRequest = () => {};
    const serverIsReady = new Promise<void>((resolve) => {
      answerRequest = resolve;
    });

    await test.step("il server ci mette un po' a rispondere", async () => {
      await page.route("**/api/auth/forgot-password", async (route) => {
        requestCount += 1;
        await serverIsReady;
        await route.fulfill({ status: 204 });
      });
    });

    await test.step("Giulia invia e poi preme di nuovo Invio nel campo email", async () => {
      await page.goto("/forgot-password");
      await page.getByLabel("Email").fill("giulia@qa.test");
      await sendLinkButton(page).click();
      await expect(sendLinkButton(page)).toBeDisabled();
      await page.getByLabel("Email").press("Enter");
    });

    await test.step("quando il server risponde, la richiesta partita è una", async () => {
      answerRequest();
      await expect(page.getByText(SENT_MESSAGE)).toBeVisible();
      expect(requestCount).toBe(1);
    });
  });

  test("se la richiesta del link non riesce, il coach sa perché e può riprovare", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("giulia@qa.test");

    await test.step("la rete cade mentre Giulia invia", async () => {
      await page.route("**/api/auth/forgot-password", (route) => route.abort("connectionrefused"));
      await sendLinkButton(page).click();
      await expect(page.getByRole("alert")).toHaveText("Connessione non disponibile.");
    });

    await test.step("al secondo invio il server dice che i tentativi sono troppi", async () => {
      await page.unrouteAll();
      await page.route("**/api/auth/forgot-password", (route) =>
        route.fulfill({
          status: 429,
          json: { error: "Too many attempts", code: "common.tooManyAttempts" },
        }),
      );
      await sendLinkButton(page).click();
      await expect(page.getByRole("alert")).toHaveText("Troppi tentativi. Riprova più tardi.");
    });

    await test.step("l'email è ancora nel campo e il pulsante è pronto", async () => {
      await expect(page.getByLabel("Email")).toHaveValue("giulia@qa.test");
      await expect(sendLinkButton(page)).toBeEnabled();
    });
  });

  test("chi apre il link dell'email sceglie una nuova password", async ({ page }) => {
    let sentBody: unknown = null;

    await test.step("il server accetta il link", async () => {
      await page.route("**/api/auth/reset-password", async (route) => {
        sentBody = route.request().postDataJSON();
        await route.fulfill({ status: 204 });
      });
    });

    await test.step("Giulia apre il link e il codice sparisce dall'indirizzo", async () => {
      await page.goto(`/reset-password?token=${FAKE_TOKEN}`);
      await expect(newPasswordField(page)).toBeVisible();
      await expect(page).toHaveURL(/\/reset-password$/);
    });

    await test.step("scrive due volte la nuova password e la salva", async () => {
      await fillNewPassword(page, NEW_PASSWORD);
      await savePasswordButton(page).click();
    });

    await test.step("legge che può accedere dal pannello o dall'app", async () => {
      await expect(page.getByRole("heading", { name: "Password aggiornata" })).toBeFocused();
      await expect(page.getByText("Accedi dal pannello o dall'app.")).toBeVisible();
      expect(sentBody).toEqual({ token: FAKE_TOKEN, newPassword: NEW_PASSWORD });
    });

    await test.step("e va alla pagina di accesso", async () => {
      await page.getByRole("link", { name: "Accedi al pannello" }).click();
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test("chi era già nel pannello, cambiata la password, deve accedere di nuovo", async ({ page, request }) => {
    const coach = await newCoach(request);

    await test.step("Giulia è già dentro il pannello e apre il link dell'email", async () => {
      await signIn(page, coach);
      const sessionRestored = page.waitForResponse("**/api/auth/me");
      await page.goto(`/reset-password?token=${FAKE_TOKEN}`);
      await sessionRestored;
    });

    await test.step("sceglie la nuova password e il server la accetta", async () => {
      await page.route("**/api/auth/reset-password", (route) => route.fulfill({ status: 204 }));
      await fillNewPassword(page, NEW_PASSWORD);
      await savePasswordButton(page).click();
    });

    await test.step("«Accedi al pannello» le chiede email e password, senza farla entrare da sola", async () => {
      await page.getByRole("link", { name: "Accedi al pannello" }).click();
      await expect(page.getByRole("button", { name: "Accedi" })).toBeVisible();
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test("una password troppo corta o ripetuta male non viene inviata", async ({ page }) => {
    let requestCount = 0;
    await page.route("**/api/auth/reset-password", async (route) => {
      requestCount += 1;
      await route.fulfill({ status: 204 });
    });
    await page.goto(`/reset-password?token=${FAKE_TOKEN}`);

    await test.step("Giulia sceglie una password di 5 caratteri", async () => {
      await fillNewPassword(page, "corta");
      await savePasswordButton(page).click();
      await expect(page.getByRole("alert")).toHaveText(
        "La nuova password deve avere almeno 8 caratteri",
      );
    });

    await test.step("ne sceglie una lunga, ma la ripete diversa", async () => {
      await fillNewPassword(page, NEW_PASSWORD, `${NEW_PASSWORD}x`);
      await savePasswordButton(page).click();
      await expect(page.getByRole("alert")).toHaveText("Le password non coincidono");
    });

    await test.step("al server non è arrivato niente", async () => {
      expect(requestCount).toBe(0);
    });
  });

  test("se il salvataggio non riesce per la rete, il link resta utilizzabile", async ({ page }) => {
    await page.goto(`/reset-password?token=${FAKE_TOKEN}`);
    await fillNewPassword(page, NEW_PASSWORD);

    await test.step("la rete cade mentre Giulia salva", async () => {
      await page.route("**/api/auth/reset-password", (route) => route.abort("connectionrefused"));
      await savePasswordButton(page).click();
      await expect(page.getByRole("alert")).toHaveText("Connessione non disponibile.");
    });

    await test.step("la rete torna e il secondo salvataggio riesce", async () => {
      await page.unrouteAll();
      await page.route("**/api/auth/reset-password", (route) => route.fulfill({ status: 204 }));
      await savePasswordButton(page).click();
      await expect(page.getByRole("heading", { name: "Password aggiornata" })).toBeVisible();
    });
  });

  test("un link che il server non riconosce invita a chiederne uno nuovo", async ({ page }) => {
    await test.step("Giulia apre un link inventato e prova a salvare", async () => {
      await page.goto("/reset-password?token=link-inventato");
      await fillNewPassword(page, NEW_PASSWORD);
      await savePasswordButton(page).click();
    });

    await test.step("legge che il link non è valido e ne chiede un altro", async () => {
      await expect(page.getByRole("heading", { name: "Link non valido" })).toBeVisible();
      await page.getByRole("link", { name: "Richiedi un nuovo link" }).click();
      await expect(page).toHaveURL(/\/forgot-password$/);
    });
  });

  test("un link senza codice invita a chiederne uno nuovo", async ({ page }) => {
    await test.step("Giulia apre l'indirizzo copiato a metà", async () => {
      await page.goto("/reset-password");
    });

    await test.step("vede subito che il link non è valido, senza campi da compilare", async () => {
      await expect(page.getByRole("heading", { name: "Link non valido" })).toBeVisible();
      await expect(newPasswordField(page)).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Richiedi un nuovo link" })).toBeVisible();
    });
  });
});
