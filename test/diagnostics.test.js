import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDiagnostics, hasIssues, truncate } from "../dist/diagnostics.js";

function baseMeta(overrides = {}) {
  return {
    finalUrl: "https://example.com/",
    og: {
      title: "Nice Title",
      description: "A fine description",
      image: "https://example.com/og.png",
      ...overrides.og,
    },
    twitter: {
      card: "summary_large_image",
      image: "https://example.com/og.png",
      ...overrides.twitter,
    },
    html: {
      title: "HTML",
      description: "desc",
      ...overrides.html,
    },
  };
}

describe("buildDiagnostics", () => {
  it("flags missing images", () => {
    const meta = baseMeta({
      og: { title: "T", description: "D", image: undefined },
      twitter: { card: "summary_large_image", image: undefined },
    });
    const diags = buildDiagnostics(meta, {}, ["x", "discord", "linkedin"]);
    assert.ok(diags.some((d) => d.code === "missing_og_image" && d.severity === "error"));
  });

  it("flags broken image probes", () => {
    const meta = baseMeta();
    const diags = buildDiagnostics(
      meta,
      {
        og: {
          url: "https://example.com/og.png",
          ok: false,
          status: 404,
          error: "HTTP 404 Not Found",
        },
      },
      ["x"],
    );
    assert.ok(diags.some((d) => d.code === "broken_image" && d.severity === "error"));
  });

  it("flags title truncation for X", () => {
    const longTitle = "X".repeat(90);
    const meta = baseMeta({ og: { title: longTitle, description: "D", image: "https://example.com/og.png" } });
    const diags = buildDiagnostics(
      meta,
      {
        og: {
          url: "https://example.com/og.png",
          ok: true,
          width: 1200,
          height: 630,
          aspectRatio: 1.905,
          byteSize: 100_000,
        },
      },
      ["x"],
    );
    assert.ok(diags.some((d) => d.code === "title_truncated" && d.platform === "x"));
  });

  it("warns on localhost image URLs", () => {
    const meta = baseMeta({
      og: {
        title: "T",
        description: "D",
        image: "http://localhost:3000/og.png",
      },
      twitter: { card: "summary_large_image", image: undefined },
    });
    const diags = buildDiagnostics(
      meta,
      {
        og: {
          url: "http://localhost:3000/og.png",
          ok: true,
          width: 1200,
          height: 630,
          aspectRatio: 1.905,
          byteSize: 50_000,
        },
      },
      ["discord"],
    );
    assert.ok(diags.some((d) => d.code === "localhost_image" && d.severity === "warn"));
  });

  it("warns on *.local and 0.0.0.0 image hosts", () => {
    for (const image of [
      "http://0.0.0.0:3000/og.png",
      "http://myapp.local/og.png",
      "http://[::1]/og.png",
    ]) {
      const meta = baseMeta({
        og: { title: "T", description: "D", image },
        twitter: { card: "summary_large_image", image: undefined },
      });
      const diags = buildDiagnostics(
        meta,
        {
          og: {
            url: image,
            ok: true,
            width: 1200,
            height: 630,
            aspectRatio: 1.905,
            byteSize: 50_000,
          },
        },
        ["discord"],
      );
      assert.ok(
        diags.some((d) => d.code === "localhost_image"),
        `expected localhost_image for ${image}`,
      );
    }
  });

  it("flags invalid twitter:card", () => {
    const meta = baseMeta({ twitter: { card: "nope", image: "https://example.com/og.png" } });
    const diags = buildDiagnostics(
      meta,
      {
        og: {
          url: "https://example.com/og.png",
          ok: true,
          width: 1200,
          height: 630,
          aspectRatio: 1.91,
          byteSize: 10_000,
        },
      },
      ["x"],
    );
    assert.ok(diags.some((d) => d.code === "invalid_twitter_card"));
  });

  it("flags under-sized images for LinkedIn", () => {
    const meta = baseMeta();
    const diags = buildDiagnostics(
      meta,
      {
        og: {
          url: "https://example.com/og.png",
          ok: true,
          width: 400,
          height: 210,
          aspectRatio: 1.905,
          byteSize: 10_000,
        },
      },
      ["linkedin"],
    );
    assert.ok(diags.some((d) => d.code === "image_undersized" && d.platform === "linkedin"));
  });
});

describe("truncate / hasIssues", () => {
  it("truncates with ellipsis", () => {
    const { text, truncated } = truncate("abcdefghij", 5);
    assert.equal(truncated, true);
    assert.equal(text, "abcd…");
  });

  it("hasIssues is true for warn/error", () => {
    assert.equal(hasIssues([{ code: "x", severity: "ok", message: "ok" }]), false);
    assert.equal(hasIssues([{ code: "x", severity: "warn", message: "w" }]), true);
  });
});
