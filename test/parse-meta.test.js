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

  it("handles quote styles, case, order, entities, and > in values", () => {
    const html = `<html><head>
      <META PROPERTY="OG:TITLE" CONTENT="A &amp; B &#39;q&#x27; &quot;d&quot; a > b">
      <meta content="Order Desc" property="og:description">
      <meta property='og:image' content='//cdn.example.com/img.png'>
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/blog/post/");
    assert.equal(meta.og.title, `A & B 'q' "d" a > b`);
    assert.equal(meta.og.description, "Order Desc");
    assert.equal(meta.og.image, "https://cdn.example.com/img.png");
  });

  it("ignores fake meta tags inside comments, script, and style", () => {
    const html = `<html><head>
      <!-- <meta property="og:title" content="Comment"> -->
      <script>var x = '<meta property="og:title" content="Script">';</script>
      <style>.x{content:'<meta property="og:title" content="Style">';}</style>
      <meta property="og:title" content="Real">
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/");
    assert.equal(meta.og.title, "Real");
  });

  it("resolves relative URLs against <base href>", () => {
    const html = `<html><head>
      <base href="https://cdn.example.com/assets/">
      <meta property="og:image" content="img.png">
      <link rel="canonical" href="/page">
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/blog/");
    assert.equal(meta.og.image, "https://cdn.example.com/assets/img.png");
    assert.equal(meta.html.canonical, "https://cdn.example.com/page");
  });

  it("does not throw on invalid numeric HTML entities", () => {
    const html = `<html><head>
      <meta property="og:title" content="&#x110000; &#999999999; ok">
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/");
    assert.match(meta.og.title ?? "", /ok/);
  });

  it("parses multiline meta tags", () => {
    const html = `<html><head>
      <meta
        property="og:title"
        content="Multiline"
      >
    </head></html>`;
    const meta = parseMetadata(html, "https://example.com/");
    assert.equal(meta.og.title, "Multiline");
  });
});
