#!/usr/bin/env node
/**
 * CI smoke: install from github: with a fresh npm cache, hit a local OG page.
 *
 * Usage:
 *   SMOKE_SPEC=github:owner/repo#sha node scripts/ci-npx-smoke.mjs
 *   node scripts/ci-npx-smoke.mjs github:owner/repo#sha
 *
 * Important: npx must be spawned asynchronously. spawnSync would block the
 * event loop and deadlock the in-process HTTP fixture server.
 */
import { createServer } from "node:http";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { deflateSync } from "node:zlib";

const EXPECTED_TITLE = "CI Smoke Product Launch";
const spec = process.argv[2] || process.env.SMOKE_SPEC;
if (!spec) {
  console.error("Missing github: spec (argv or SMOKE_SPEC).");
  process.exit(2);
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1;
    }
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

/** Minimal valid RGB PNG. */
function tinyPng(width = 1200, height = 630) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const row = Buffer.alloc(1 + width * 3);
  const rows = [];
  for (let y = 0; y < height; y++) rows.push(row);
  const idat = deflateSync(Buffer.concat(rows));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function runNpx(args, cacheDir) {
  return new Promise((resolve) => {
    const child = spawn("npx", ["--yes", ...args], {
      env: { ...process.env, npm_config_cache: cacheDir },
      // Windows needs a shell so npx.cmd resolves.
      shell: process.platform === "win32",
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
    }, 300_000);
    child.on("close", (status, signal) => {
      clearTimeout(timer);
      resolve({ status: status ?? 1, signal, stdout, stderr });
    });
  });
}

const fixtureDir = mkdtempSync(join(tmpdir(), "og-smoke-fix-"));
const cacheDir = mkdtempSync(join(tmpdir(), "og-smoke-cache-"));
writeFileSync(join(fixtureDir, "og.png"), tinyPng());
writeFileSync(
  join(fixtureDir, "index.html"),
  `<!doctype html>
<html><head>
<meta charset="utf-8"/>
<meta property="og:title" content="${EXPECTED_TITLE}"/>
<meta property="og:description" content="CI smoke description for social cards."/>
<meta property="og:image" content="/og.png"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${EXPECTED_TITLE}"/>
<meta name="twitter:image" content="/og.png"/>
</head><body>ci-smoke</body></html>
`,
);

const server = createServer((req, res) => {
  try {
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(readFileSync(join(fixtureDir, "index.html")));
      return;
    }
    if (req.url === "/og.png") {
      res.writeHead(200, { "content-type": "image/png" });
      res.end(readFileSync(join(fixtureDir, "og.png")));
      return;
    }
    res.writeHead(404);
    res.end("missing");
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

await new Promise((resolve, reject) => {
  server.listen(0, "127.0.0.1", resolve);
  server.on("error", reject);
});

const { port } = server.address();
// Prefer 127.0.0.1 so we do not depend on localhost -> ::1 resolution.
const target = `127.0.0.1:${port}`;
let failed = false;

try {
  console.log(`smoke spec=${spec} target=${target}`);

  const help = await runNpx([spec, "--help"], cacheDir);
  if (help.status !== 0) {
    console.error(help.stdout);
    console.error(help.stderr);
    throw new Error(`npx --help failed with status ${help.status}`);
  }
  if (!/Usage:\s+og-preview/.test(help.stdout)) {
    console.error(help.stdout);
    throw new Error("npx --help output missing Usage: og-preview");
  }
  console.log("help ok");

  const jsonRun = await runNpx([spec, target, "--json"], cacheDir);
  if (jsonRun.status !== 0) {
    console.error(jsonRun.stdout);
    console.error(jsonRun.stderr);
    throw new Error(`npx --json failed with status ${jsonRun.status}`);
  }

  // npx may print npm notices after JSON; take the outermost object.
  const start = jsonRun.stdout.indexOf("{");
  const end = jsonRun.stdout.lastIndexOf("}");
  if (start < 0 || end < 0) {
    console.error(jsonRun.stdout);
    throw new Error("no JSON object in npx --json output");
  }
  const payload = JSON.parse(jsonRun.stdout.slice(start, end + 1));
  const title = payload?.metadata?.og?.title;
  if (title !== EXPECTED_TITLE) {
    console.error(JSON.stringify(payload.metadata, null, 2));
    throw new Error(
      `expected title ${JSON.stringify(EXPECTED_TITLE)}, got ${JSON.stringify(title)}`,
    );
  }
  console.log("json ok", title);
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await new Promise((r) => server.close(r));
  try {
    rmSync(fixtureDir, { recursive: true, force: true });
    rmSync(cacheDir, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

process.exit(failed ? 1 : 0);
