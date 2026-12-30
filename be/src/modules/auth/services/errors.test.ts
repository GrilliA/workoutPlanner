import assert from "node:assert/strict";
import { test } from "node:test";
import { TRANSLATED_LANGUAGES, codesOf, errorCodesWithoutCopy } from "../../../utils/errorCodesWithoutCopy";
import { AUTH_ERRORS } from "../errors";

for (const language of TRANSLATED_LANGUAGES) {
  test(`every auth error code has ${language} copy`, () => {
    assert.deepEqual(errorCodesWithoutCopy(codesOf(AUTH_ERRORS), language), []);
  });
}
