import assert from "node:assert/strict";
import { test } from "node:test";
import { COMMON_ERRORS } from "./commonErrors";
import { TRANSLATED_LANGUAGES, errorCodesWithoutCopy } from "./errorCodesWithoutCopy";

for (const language of TRANSLATED_LANGUAGES) {
  test(`every common error code has ${language} copy`, () => {
    assert.deepEqual(errorCodesWithoutCopy(COMMON_ERRORS, language), []);
  });
}
