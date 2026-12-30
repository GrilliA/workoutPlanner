import assert from "node:assert/strict";
import { test } from "node:test";
import { clientEmail, deletedAccountEmail, isDeletedAccountEmail } from "./deletedAccount";

test("the placeholder is recognized and never sent to a client", () => {
  const placeholder = deletedAccountEmail(12);

  assert.equal(placeholder, "deleted:12");
  assert.equal(isDeletedAccountEmail(placeholder), true);
  assert.equal(clientEmail(placeholder), "");
});

test("a real email is sent as it is, also one that starts with the same word", () => {
  const email = "deleted.person@example.com";

  assert.equal(isDeletedAccountEmail(email), false);
  assert.equal(clientEmail(email), email);
});
