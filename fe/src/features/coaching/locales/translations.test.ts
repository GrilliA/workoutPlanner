import assert from "node:assert/strict";
import { test } from "node:test";
import { missingTranslationKeys } from "@shared/i18n";
import { coachingLocales } from "./index";

test("coaching: Italian and English have the same keys", () => {
  assert.deepEqual(missingTranslationKeys(coachingLocales.it, coachingLocales.en), []);
  assert.deepEqual(missingTranslationKeys(coachingLocales.en, coachingLocales.it), []);
});
