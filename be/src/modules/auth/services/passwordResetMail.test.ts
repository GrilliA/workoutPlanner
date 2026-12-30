import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPasswordResetMail, buildResetLink } from "./passwordResetMail";

describe("password reset email", () => {
  it("adds the token to the link and keeps the page's own parameters", () => {
    assert.equal(
      buildResetLink("https://example.com/app/reset-password", "abc_-1"),
      "https://example.com/app/reset-password?token=abc_-1",
    );
    assert.equal(
      buildResetLink("https://example.com/reset?lang=it", "abc"),
      "https://example.com/reset?lang=it&token=abc",
    );
  });

  it("carries the link and its validity in text and html", () => {
    const mail = buildPasswordResetMail("https://example.com/reset?lang=it&token=abc", 1);

    assert.match(mail.subject, /password/);
    assert.ok(mail.text.includes("https://example.com/reset?lang=it&token=abc"));
    assert.ok(mail.html.includes('href="https://example.com/reset?lang=it&amp;token=abc"'));
    assert.match(mail.text, /vale per 1 ora /);
    assert.match(mail.html, /vale per 1 ora /);
    assert.match(buildPasswordResetMail("https://example.com", 2).text, /vale per 2 ore /);
  });
});
