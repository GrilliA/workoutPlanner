import assert from "node:assert/strict";
import { test } from "node:test";
import { missingTranslationKeys } from "@shared/i18n";
import { subscriptionsLocales } from "./index";

test("subscriptions: Italian and English have the same keys", () => {
  assert.deepEqual(missingTranslationKeys(subscriptionsLocales.it, subscriptionsLocales.en), []);
  assert.deepEqual(missingTranslationKeys(subscriptionsLocales.en, subscriptionsLocales.it), []);
});
