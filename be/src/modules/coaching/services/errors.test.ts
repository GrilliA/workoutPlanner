import assert from "node:assert/strict";
import { test } from "node:test";
import { TRANSLATED_LANGUAGES, codesOf, errorCodesWithoutCopy } from "../../../utils/errorCodesWithoutCopy";
import { COACHING_ERRORS } from "../errors";

for (const language of TRANSLATED_LANGUAGES) {
  test(`every coaching error code has ${language} copy`, () => {
    assert.deepEqual(errorCodesWithoutCopy(codesOf(COACHING_ERRORS), language), []);
  });
}
