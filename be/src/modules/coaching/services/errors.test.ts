import assert from "node:assert/strict";
import { test } from "node:test";
import { TRANSLATED_LANGUAGES, errorCodesWithoutCopy } from "../../../utils/errorCodesWithoutCopy";
import { COACHING_ERRORS } from "../errors";

for (const language of TRANSLATED_LANGUAGES) {
  test(`every coaching error code has ${language} copy`, () => {
    assert.deepEqual(errorCodesWithoutCopy(COACHING_ERRORS, language), []);
  });
}
