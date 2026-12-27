import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, isLocalHost } from "../dist/normalize-url.js";

describe("normalizeUrl", () => {
  it("keeps absolute https URLs", () => {
    assert.equal(normalizeUrl("https://example.com/path"), "https://example.com/path");
  });

  it("normalizes port shorthand :3000", () => {
    assert.equal(normalizeUrl(":3000"), new URL("http://localhost:3000").href);
  });

  it("normalizes localhost:3000", () => {
    assert.equal(normalizeUrl("localhost:3000"), new URL("http://localhost:3000").href);
  });

  it("normalizes 127.0.0.1:8080", () => {
    assert.equal(normalizeUrl("127.0.0.1:8080"), new URL("http://127.0.0.1:8080").href);
  });

  it("assumes https for bare hosts", () => {
    assert.equal(normalizeUrl("example.com"), new URL("https://example.com").href);
  });

  it("rejects empty input", () => {
    assert.throws(() => normalizeUrl(""), /URL is required/);
  });
});

describe("isLocalHost", () => {
  it("detects localhost and loopback", () => {
    assert.equal(isLocalHost("localhost"), true);
    assert.equal(isLocalHost("127.0.0.1"), true);
    assert.equal(isLocalHost("example.com"), false);
  });
});
