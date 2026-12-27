import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseMetadata,
  effectiveTitle,
  effectiveDescription,
  resolveUrl,
} from "../dist/parse-meta.js";

describe("parseMetadata", () => {
  it("parses Open Graph, Twitter, and HTML fallbacks", () => {
    const html = `<!DOCTYPE html><html><head>
      <title>HTML Title</title>
      <meta name="description" content="HTML desc">
      <link rel="canonical" href="/canonical">
      <meta property="og:title" content="OG Title">
      <meta property="og:description" content="OG Desc">
      <meta property="og:image" content="/og.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
      <meta property="og:image:alt" content="Alt text">
      <meta property="og:url" content="https://example.com/page">
      <meta property="og:type" content="website">
      <meta property="og:site_name" content="Example">
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:title" content="Tw Title">
      <meta name="twitter:description" content="Tw Desc">
      <meta name="twitter:image" content="/tw.png">
      <meta name="twitter:site" content="@example">
      <meta name="twitter:creator" content="@author">
    </head><body></body></html>`;

    const meta = parseMetadata(html, "https://example.com/page");
    assert.equal(meta.og.title, "OG Title");
    assert.equal(meta.og.description, "OG Desc");
    assert.equal(meta.og.image, "https://example.com/og.png");
    assert.equal(meta.og.imageWidth, 1200);
    assert.equal(meta.og.imageHeight, 630);
    assert.equal(meta.og.imageAlt, "Alt text");
    assert.equal(meta.og.siteName, "Example");
    assert.equal(meta.twitter.card, "summary_large_image");
    assert.equal(meta.twitter.image, "https://example.com/tw.png");
    assert.equal(meta.html.title, "HTML Title");
    assert.equal(meta.html.description, "HTML desc");
    assert.equal(meta.html.canonical, "https://example.com/canonical");
  });

  it("falls back to HTML title and description", () => {
    const html = `<html><head>
      <title>Only Title</title>
      <meta name="description" content="Only Desc">
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/");
    assert.equal(effectiveTitle(meta), "Only Title");
    assert.equal(effectiveDescription(meta), "Only Desc");
  });

  it("resolves relative image URLs", () => {
    assert.equal(
      resolveUrl("/img.png", "https://example.com/blog/post"),
      "https://example.com/img.png",
    );
  });
});
