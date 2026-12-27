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

  it("treats --html --json as html=true (does not consume --json)", () => {
    const opts = parseArgs([
      "node",
      "og-preview",
      "localhost:3000",
      "--html",
      "--json",
    ]);
    assert.equal(opts.html, true);
    assert.equal(opts.json, true);
  });

  it("rejects unknown flags", () => {
    assert.throws(
      () => parseArgs(["node", "og-preview", "x", "--nope"]),
      /Unknown option/,
    );
  });

  it("rejects invalid --timeout values", () => {
    for (const bad of ["0", "-1", "NaN", "abc", "1000ms", "1e3", ""]) {
      assert.throws(
        () =>
          parseArgs(
            bad === ""
              ? ["node", "og-preview", "x.com", "--timeout"]
              : ["node", "og-preview", "x.com", "--timeout", bad],
          ),
        /Invalid --timeout/,
      );
    }
  });

  it("rejects invalid --platform values", () => {
    assert.throws(
      () => parseArgs(["node", "og-preview", "x.com", "--platform", "facebook"]),
      /Invalid --platform/,
    );
  });
});
