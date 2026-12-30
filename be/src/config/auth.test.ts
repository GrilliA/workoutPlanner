import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { authConfig } from "./auth";

describe("resetLinkBase", () => {
  const configuredValue = process.env.RESET_LINK_BASE;

  afterEach(() => {
    if (configuredValue === undefined) {
      delete process.env.RESET_LINK_BASE;
      return;
    }
    process.env.RESET_LINK_BASE = configuredValue;
  });

  it("accepts http and https pages", () => {
    for (const page of ["https://example.com/reset-password", "http://localhost:5173/reset-password"]) {
      process.env.RESET_LINK_BASE = ` ${page} `;
      assert.equal(authConfig.resetLinkBase(), page);
    }
  });

  it("is not configured when it is missing, malformed or not a web page", () => {
    delete process.env.RESET_LINK_BASE;
    assert.equal(authConfig.resetLinkBase(), null);

    for (const value of ["", "example.com/reset", "localhost:5173/reset", "javascript:alert(1)", "ftp://example.com/reset"]) {
      process.env.RESET_LINK_BASE = value;
      assert.equal(authConfig.resetLinkBase(), null, value);
    }
  });
});
