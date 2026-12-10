import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { translateApiErrorMessage } from "./knownErrorMessages.ts";

describe("translateApiErrorMessage", () => {
  it("translates an exact backend string of a module without codes", () => {
    assert.equal(
      translateApiErrorMessage("Client not found"),
      "Questo cliente non è più collegato a te.",
    );
    assert.equal(
      translateApiErrorMessage("setPrescriptions must have at most 30 sets"),
      "Un esercizio può avere al massimo 30 serie.",
    );
  });

  it("asks for a name without assuming it is an offer", () => {
    assert.equal(translateApiErrorMessage("name is required"), "Inserisci il nome.");
  });

  // The subscriptions errors arrive with a code (packages/shared/src/i18n/locales/*/errors.json).
  it("no longer holds the subscriptions errors", () => {
    assert.equal(translateApiErrorMessage("Subscription has ended"), null);
    assert.equal(translateApiErrorMessage("paidOn must be YYYY-MM-DD"), null);
  });

  it("returns null for an unknown string", () => {
    assert.equal(translateApiErrorMessage("Email already registered"), null);
  });
});
