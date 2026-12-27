import http from "node:http";
import { once } from "node:events";

/** Minimal valid 1×1 PNG (red pixel). */
export function tinyPng(width = 1, height = 1) {
  // Build a valid PNG with given IHDR dimensions (uncompressed IDAT for 1x1 only for tiny;
  // for arbitrary dims we still write IHDR — probes only read headers.
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type RGB
  const ihdr = pngChunk("IHDR", ihdrData);
  // Minimal IDAT + IEND so some decoders accept it; probe only needs IHDR.
  const idat = pngChunk("IDAT", Buffer.from([0x08, 0x1d, 0x01, 0x00, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01]));
  const iend = pngChunk("IEND", Buffer.alloc(0));
  return Buffer.concat([signature, ihdr, idat, iend]);
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Minimal JPEG SOF0 header with dimensions (not a full valid JPEG, enough for probe). */
export function jpegHeader(width, height) {
  const parts = [
    Buffer.from([0xff, 0xd8]), // SOI
    Buffer.from([0xff, 0xe0, 0x00, 0x10]), // APP0 length
    Buffer.from("JFIF\0"),
    Buffer.from([0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]),
    Buffer.from([0xff, 0xc0, 0x00, 0x0b, 0x08]), // SOF0
  ];
  const dims = Buffer.alloc(4);
  dims.writeUInt16BE(height, 0);
  dims.writeUInt16BE(width, 2);
  return Buffer.concat([...parts, dims, Buffer.from([0x01, 0x11, 0x00])]);
}

export function gifHeader(width, height) {
  const buf = Buffer.alloc(10);
  buf.write("GIF89a", 0);
  buf.writeUInt16LE(width, 6);
  buf.writeUInt16LE(height, 8);
  return buf;
}

/**
 * Start a local test HTTP server with route handlers.
 * handlers: Record<path, (req, res) => void | { status, headers, body }>
 */
export async function startTestServer(routes) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const handler = routes[url.pathname];
    if (!handler) {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
      return;
    }
    const result = typeof handler === "function" ? handler(req, res, url) : handler;
    if (result === undefined) return; // handler wrote response
    const { status = 200, headers = {}, body = "" } = result;
    res.writeHead(status, headers);
    res.end(body);
  });

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    port,
    async close() {
      server.close();
      await once(server, "close");
    },
  };
}

export function htmlPage(tags) {
  return `<!DOCTYPE html>
<html>
<head>
${tags}
</head>
<body><h1>test</h1></body>
</html>`;
}
