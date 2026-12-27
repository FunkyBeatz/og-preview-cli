import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseArgs } from "../dist/args.js";

describe("parseArgs", () => {
  it("parses target and flags", () => {
    const opts = parseArgs([
      "node",
      "og-preview",
      "localhost:3000",
      "--platform",
      "x",
      "--json",
      "--strict",
      "--html",
      "out.html",
      "--open",
      "--timeout",
      "5000",
    ]);
    assert.equal(opts.target, "localhost:3000");
    assert.equal(opts.platform, "x");
    assert.equal(opts.json, true);
    assert.equal(opts.strict, true);
    assert.equal(opts.html, "out.html");
    assert.equal(opts.open, true);
    assert.equal(opts.timeout, 5000);
  });

  it("allows --html without filename", () => {
    const opts = parseArgs(["node", "og-preview", ":3000", "--html"]);
    assert.equal(opts.html, true);
  });

  it("rejects unknown flags", () => {
    assert.throws(
      () => parseArgs(["node", "og-preview", "x", "--nope"]),
      /Unknown option/,
    );
  });
});
