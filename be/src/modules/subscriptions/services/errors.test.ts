import assert from "node:assert/strict";
import { test } from "node:test";
import { TRANSLATED_LANGUAGES, errorCodesWithoutCopy } from "../../../utils/errorCodesWithoutCopy";
import { SUBSCRIPTION_ERROR_CODES } from "../errors";

for (const language of TRANSLATED_LANGUAGES) {
  test(`every subscriptions error code has ${language} copy`, () => {
    assert.deepEqual(errorCodesWithoutCopy(SUBSCRIPTION_ERROR_CODES, language), []);
  });
}
