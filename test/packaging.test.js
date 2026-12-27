import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("packaging / open-source boundaries", () => {
  it("package.json author is FunkyBeatz only", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    assert.equal(pkg.author, "FunkyBeatz");
    assert.match(pkg.repository.url, /FunkyBeatz\/og-preview-cli/);
    assert.equal(pkg.bin["og-preview"], "./dist/cli.js");
    assert.equal(pkg.type, "module");
    assert.equal(pkg.engines.node, ">=18");
    assert.ok(pkg.files.includes("dist"));
  });

  it("LICENSE copyright is FunkyBeatz", () => {
    const license = readFileSync(join(root, "LICENSE"), "utf8");
    assert.match(license, /Copyright \(c\) 2026 FunkyBeatz/);
    assert.equal(/Webfrens/i.test(license), false);
  });

  it("repo text has no Webfrens identity leak", () => {
    for (const rel of [
      "package.json",
      "LICENSE",
      "README.md",
      "src/cli.ts",
      "src/index.ts",
    ]) {
      const text = readFileSync(join(root, rel), "utf8");
      assert.equal(/Webfrens/i.test(text), false, rel);
    }
  });

  it("built CLI has shebang and is executable", () => {
    const cliPath = join(root, "dist/cli.js");
    const source = readFileSync(cliPath, "utf8");
    assert.ok(source.startsWith("#!/usr/bin/env node"));
    const mode = statSync(cliPath).mode & 0o111;
    assert.ok(mode !== 0, "dist/cli.js should be executable");
  });
});
