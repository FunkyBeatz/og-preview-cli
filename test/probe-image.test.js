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

  it("reads progressive JPEG SOF2 and skips EXIF thumbnail SOF", () => {
    const thumbSof = Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x20, 0x01,
      0x11, 0x00, 0xff, 0xd9,
    ]);
    const app1Data = Buffer.concat([Buffer.from("Exif\0\0"), thumbSof]);
    const app1Len = Buffer.alloc(2);
    app1Len.writeUInt16BE(app1Data.length + 2, 0);
    const realSof = Buffer.from([
      0xff, 0xc2, 0x00, 0x0b, 0x08, 0x02, 0x76, 0x04, 0xb0, 0x01, 0x11, 0x00,
    ]);
    const buf = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      Buffer.from([0xff, 0xe1]),
      app1Len,
      app1Data,
      realSof,
    ]);
    const dims = readImageDimensions(buf);
    assert.ok(dims);
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
  });

  it("returns null for truncated or corrupt JPEG without looping", () => {
    assert.equal(readImageDimensions(Buffer.from([0xff, 0xd8, 0xff])), null);
    assert.equal(
      readImageDimensions(
        Buffer.concat([
          Buffer.from([0xff, 0xd8, 0xff, 0xfe, 0x00, 0x00]), // COM length 0
        ]),
      ),
      null,
    );
    const allFf = Buffer.alloc(64, 0xff);
    allFf[0] = 0xff;
    allFf[1] = 0xd8;
    assert.equal(readImageDimensions(allFf), null);
  });

  it("reads GIF dimensions", () => {
    const buf = gifHeader(640, 360);
    const dims = readImageDimensions(buf);
    assert.ok(dims);
    assert.equal(dims.width, 640);
    assert.equal(dims.height, 360);
    assert.equal(dims.format, "image/gif");
  });

  it("reads WebP VP8X / VP8L / VP8 dimensions", () => {
    const vp8x = Buffer.alloc(30);
    vp8x.write("RIFF", 0);
    vp8x.writeUInt32LE(22, 4);
    vp8x.write("WEBP", 8);
    vp8x.write("VP8X", 12);
    vp8x.writeUInt32LE(10, 16);
    vp8x.writeUIntLE(1199, 24, 3);
    vp8x.writeUIntLE(629, 27, 3);
    assert.deepEqual(
      { ...readImageDimensions(vp8x) },
      { width: 1200, height: 630, format: "image/webp" },
    );

    const vp8l = Buffer.alloc(25);
    vp8l.write("RIFF", 0);
    vp8l.writeUInt32LE(17, 4);
    vp8l.write("WEBP", 8);
    vp8l.write("VP8L", 12);
    vp8l.writeUInt32LE(9, 16);
    vp8l[20] = 0x2f;
    vp8l.writeUInt32LE((799) | (599 << 14), 21);
    assert.deepEqual(
      { ...readImageDimensions(vp8l) },
      { width: 800, height: 600, format: "image/webp" },
    );

    const vp8 = Buffer.alloc(30);
    vp8.write("RIFF", 0);
    vp8.writeUInt32LE(22, 4);
    vp8.write("WEBP", 8);
    vp8.write("VP8 ", 12);
    vp8.writeUInt32LE(10, 16);
    vp8[23] = 0x9d;
    vp8[24] = 0x01;
    vp8[25] = 0x2a;
    vp8.writeUInt16LE(1200, 26);
    vp8.writeUInt16LE(630, 28);
    assert.deepEqual(
      { ...readImageDimensions(vp8) },
      { width: 1200, height: 630, format: "image/webp" },
    );
  });

  it("reads SVG viewBox and prefers it over percentage width/height", () => {
    const svg = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="50%" viewBox="0 0 1200 630"></svg>`,
    );
    const dims = readImageDimensions(svg);
    assert.ok(dims);
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
    assert.equal(dims.format, "image/svg+xml");
  });

  it("reads SVG px widths", () => {
    const dims = readImageDimensions(
      Buffer.from(`<svg width="1200px" height="630px"></svg>`),
    );
    assert.ok(dims);
    assert.equal(dims.width, 1200);
    assert.equal(dims.height, 630);
  });

  it("returns null for garbage", () => {
    assert.equal(readImageDimensions(Buffer.from("not-an-image")), null);
    assert.equal(readImageDimensions(Buffer.alloc(0)), null);
  });
});
