import assert from "node:assert/strict";
import { test } from "node:test";
import { pickSupportedLanguage } from "./languages";

test("picks the first supported language among the preferred ones", () => {
  assert.equal(pickSupportedLanguage(["de-DE", "en-GB", "it-IT"]), "en");
});

test("reads the language code without the region, in any case", () => {
  assert.equal(pickSupportedLanguage(["IT-it"]), "it");
});

test("falls back to Italian when no preferred language is supported", () => {
  assert.equal(pickSupportedLanguage(["fr-FR"]), "it");
  assert.equal(pickSupportedLanguage([]), "it");
});
