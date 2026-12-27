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

  it("normalizes IPv6 loopback [::1]:3000", () => {
    assert.equal(normalizeUrl("[::1]:3000"), new URL("http://[::1]:3000").href);
  });

  it("normalizes bare ::1", () => {
    assert.equal(normalizeUrl("::1"), new URL("http://[::1]").href);
  });

  it("normalizes 0.0.0.0:3000 over http", () => {
    assert.equal(normalizeUrl("0.0.0.0:3000"), new URL("http://0.0.0.0:3000").href);
  });

  it("preserves path, query, and hash", () => {
    assert.equal(
      normalizeUrl("example.com/path?q=1#hash"),
      "https://example.com/path?q=1#hash",
    );
  });

  it("assumes https for bare hosts", () => {
    assert.equal(normalizeUrl("example.com"), new URL("https://example.com").href);
  });

  it("rejects empty input", () => {
    assert.throws(() => normalizeUrl(""), /URL is required/);
  });

  it("rejects javascript: URLs", () => {
    assert.throws(() => normalizeUrl("javascript:alert(1)"), /Invalid URL/);
  });
});

describe("isLocalHost", () => {
  it("detects localhost and loopback variants", () => {
    assert.equal(isLocalHost("localhost"), true);
    assert.equal(isLocalHost("127.0.0.1"), true);
    assert.equal(isLocalHost("::1"), true);
    assert.equal(isLocalHost("[::1]"), true);
    assert.equal(isLocalHost("0.0.0.0"), true);
    assert.equal(isLocalHost("myapp.local"), true);
    assert.equal(isLocalHost("Foo.Local"), true);
    assert.equal(isLocalHost("example.com"), false);
    assert.equal(isLocalHost("192.168.1.1"), false);
  });
});
