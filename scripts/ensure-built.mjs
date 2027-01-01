#!/usr/bin/env node
/**
 * prepare helper for GitHub installs.
 *
 * npm install -g github:... can run prepare before local bin links exist
 * (global config leaks into the nested install). Prefer building when
 * TypeScript is available; otherwise accept a committed dist/.
 */
import { chmodSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tscJs = join(root, "node_modules", "typescript", "lib", "tsc.js");
const cliJs = join(root, "dist", "cli.js");

if (existsSync(tscJs)) {
  const result = spawnSync(process.execPath, [tscJs, "-p", "tsconfig.json"], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.status) {
    process.exit(result.status ?? 1);
  }
  chmodSync(cliJs, 0o755);
  process.exit(0);
}

if (existsSync(cliJs)) {
  try {
    chmodSync(cliJs, 0o755);
  } catch {
    // Non-fatal on filesystems that ignore mode.
  }
  process.exit(0);
}

console.error(
  "og-preview-cli prepare: TypeScript is not installed and dist/cli.js is missing.",
);
process.exit(1);
