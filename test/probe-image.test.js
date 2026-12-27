import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readImageDimensions } from "../dist/probe-image.js";
import { tinyPng, jpegHeader, gifHeader } from "./helpers.js";

describe("readImageDimensions", () => {
  it("reads PNG dimensions from IHDR", () => {
    const buf = tinyPng(1200, 630);
    const dims = readImageDimensions(buf);
    assert.ok(dims);
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
    assert.equal(dims.format, "image/png");
  });

  it("reads JPEG dimensions from SOF0", () => {
    const buf = jpegHeader(800, 418);
    const dims = readImageDimensions(buf);
    assert.ok(dims);
    assert.equal(dims.width, 800);
    assert.equal(dims.height, 418);
    assert.equal(dims.format, "image/jpeg");
  });

  it("reads GIF dimensions", () => {
    const buf = gifHeader(640, 360);
    const dims = readImageDimensions(buf);
    assert.ok(dims);
    assert.equal(dims.width, 640);
    assert.equal(dims.height, 360);
    assert.equal(dims.format, "image/gif");
  });

  it("reads SVG viewBox dimensions", () => {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"></svg>`,
    );
    const dims = readImageDimensions(svg);
    assert.ok(dims);
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
    assert.equal(dims.format, "image/svg+xml");
  });

  it("returns null for garbage", () => {
    assert.equal(readImageDimensions(Buffer.from("not-an-image")), null);
  });
});
