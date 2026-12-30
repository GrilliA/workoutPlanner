import assert from "node:assert/strict";
import { test } from "node:test";
import { sharedResources } from "./index";
import { missingTranslationKeys } from "./missingTranslationKeys";

test("every shared Italian key has an English translation", () => {
  assert.deepEqual(missingTranslationKeys(sharedResources.it, sharedResources.en), []);
});

test("English has no shared key that Italian lacks", () => {
  assert.deepEqual(missingTranslationKeys(sharedResources.en, sharedResources.it), []);
});
