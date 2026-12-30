import assert from "node:assert/strict";
import { test } from "node:test";
import { missingTranslationKeys } from "@shared/i18n";
import { authLocales } from "./index";

test("auth: Italian and English have the same keys", () => {
  assert.deepEqual(missingTranslationKeys(authLocales.it, authLocales.en), []);
  assert.deepEqual(missingTranslationKeys(authLocales.en, authLocales.it), []);
});
