import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { startTestServer, tinyPng, htmlPage } from "./helpers.js";
import { runPreview } from "../dist/run.js";
import { hasIssues } from "../dist/diagnostics.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const cliPath = join(__dirname, "../dist/cli.js");

describe("localhost integration", () => {
  let server;
  let goodPng;
  let smallPng;

  before(async () => {
    goodPng = tinyPng(1200, 630);
    smallPng = tinyPng(100, 100);

    server = await startTestServer({
      "/": {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
        body: htmlPage(`
          <title>Fallback Title</title>
          <meta name="description" content="Fallback description for the page.">
          <meta property="og:title" content="OG Integration Title">
          <meta property="og:description" content="OG integration description that is long enough.">
          <meta property="og:image" content="/og.png">
          <meta property="og:type" content="website">
          <meta property="og:site_name" content="Test Site">
          <meta name="twitter:card" content="summary_large_image">
          <meta name="twitter:image" content="/og.png">
        `),
      },
      "/broken": {
        status: 200,
        headers: { "content-type": "text/html" },
        body: htmlPage(`
          <meta property="og:title" content="Broken Image Page">
          <meta property="og:description" content="Has a broken image.">
          <meta property="og:image" content="/missing.png">
          <meta name="twitter:card" content="summary_large_image">
        `),
      },
      "/truncate": {
        status: 200,
        headers: { "content-type": "text/html" },
        body: htmlPage(`
          <meta property="og:title" content="${"T".repeat(100)}">
          <meta property="og:description" content="${"D".repeat(400)}">
          <meta property="og:image" content="/og.png">
          <meta name="twitter:card" content="summary_large_image">
        `),
      },
      "/small-image": {
        status: 200,
        headers: { "content-type": "text/html" },
        body: htmlPage(`
          <meta property="og:title" content="Small">
          <meta property="og:description" content="Small image page">
          <meta property="og:image" content="/small.png">
          <meta name="twitter:card" content="summary">
        `),
      },
      "/og.png": {
        status: 200,
        headers: { "content-type": "image/png" },
        body: goodPng,
      },
      "/small.png": {
        status: 200,
        headers: { "content-type": "image/png" },
        body: smallPng,
      },
      "/missing.png": {
        status: 404,
        headers: { "content-type": "text/plain" },
        body: "gone",
      },
      "/redirect": (req, res) => {
        res.writeHead(302, { Location: "/" });
        res.end();
      },
    });
  });

  after(async () => {
    await server.close();
  });

  it("fetches localhost metadata and probes images", async () => {
    const result = await runPreview({
      target: `127.0.0.1:${server.port}`,
      timeout: 5000,
    });
    assert.equal(result.metadata.og.title, "OG Integration Title");
    assert.ok(result.images.og?.ok);
    assert.equal(result.images.og?.width, 1200);
    assert.equal(result.images.og?.height, 630);
    assert.equal(result.previews.length, 3);
    assert.ok(result.diagnostics.some((d) => d.code === "localhost_image"));
  });

  it("follows redirects", async () => {
    const result = await runPreview({
      target: `${server.baseUrl}/redirect`,
      timeout: 5000,
    });
    assert.equal(result.metadata.og.title, "OG Integration Title");
    assert.match(result.finalUrl, /\/$/);
  });

  it("detects broken image URLs", async () => {
    const result = await runPreview({
      target: `${server.baseUrl}/broken`,
      timeout: 5000,
    });
    assert.equal(result.images.og?.ok, false);
    assert.ok(result.diagnostics.some((d) => d.code === "broken_image"));
    assert.equal(hasIssues(result.diagnostics), true);
  });

  it("warns on truncated titles and descriptions", async () => {
    const result = await runPreview({
      target: `${server.baseUrl}/truncate`,
      platform: "x",
      timeout: 5000,
    });
    assert.equal(result.previews.length, 1);
    assert.equal(result.previews[0].titleTruncated, true);
    assert.equal(result.previews[0].descriptionTruncated, true);
    assert.ok(result.diagnostics.some((d) => d.code === "title_truncated"));
    assert.ok(result.diagnostics.some((d) => d.code === "description_truncated"));
  });

  it("flags under-sized image aspect/dimensions", async () => {
    const result = await runPreview({
      target: `${server.baseUrl}/small-image`,
      timeout: 5000,
    });
    assert.ok(result.images.og?.ok);
    assert.equal(result.images.og?.width, 100);
    assert.ok(
      result.diagnostics.some(
        (d) => d.code === "image_undersized" || d.code === "image_aspect",
      ),
    );
  });

  it("CLI --json outputs machine-readable payload", async () => {
    const { stdout, code } = await runCli([
      `127.0.0.1:${server.port}`,
      "--json",
      "--timeout",
      "5000",
    ]);
    assert.equal(code, 0);
    const payload = JSON.parse(stdout);
    assert.equal(payload.metadata.og.title, "OG Integration Title");
    assert.ok(Array.isArray(payload.diagnostics));
    assert.ok(Array.isArray(payload.previews));
  });

  it("CLI --strict exits 1 when warnings/errors exist", async () => {
    const { code } = await runCli([
      `${server.baseUrl}/broken`,
      "--strict",
      "--json",
      "--timeout",
      "5000",
    ]);
    assert.equal(code, 1);
  });

  it("CLI --platform filters previews", async () => {
    const { stdout, code } = await runCli([
      `127.0.0.1:${server.port}`,
      "--json",
      "--platform",
      "discord",
      "--timeout",
      "5000",
    ]);
    assert.equal(code, 0);
    const payload = JSON.parse(stdout);
    assert.equal(payload.previews.length, 1);
    assert.equal(payload.previews[0].platform, "discord");
  });

  it("CLI --json missing URL stays machine-readable on stdout", async () => {
    const { stdout, stderr, code } = await runCli(["--json"]);
    assert.equal(code, 1);
    assert.equal(stderr, "");
    const payload = JSON.parse(stdout);
    assert.equal(payload.error, "Missing URL");
  });

  it("CLI --json keeps stderr clean on invalid URL", async () => {
    const { stdout, stderr, code } = await runCli([
      "not a valid url!!!",
      "--json",
    ]);
    assert.equal(code, 1);
    assert.equal(stderr, "");
    const payload = JSON.parse(stdout);
    assert.match(payload.error, /Invalid URL/);
  });
});

function runCli(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [cliPath, ...args], {
      env: { ...process.env, NO_COLOR: "1" },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.on("close", (code) => {
      resolve({ stdout, stderr, code: code ?? 1 });
    });
  });
}
