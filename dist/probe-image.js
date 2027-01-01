const IMAGE_CONTENT_TYPES = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/gif",
    "image/webp",
    "image/svg+xml",
    "image/svg",
];
/**
 * Probe an image URL for status, content-type, size, and pixel dimensions.
 * Reads image headers only (PNG/JPEG/GIF/WebP/SVG) — no native deps.
 */
export async function probeImage(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, {
            redirect: "follow",
            signal: controller.signal,
            headers: {
                Accept: "image/*,*/*;q=0.8",
                "User-Agent": "og-preview/1.0 (+https://github.com/FunkyBeatz/og-preview-cli)",
            },
        });
        const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
        if (!response.ok) {
            return {
                url,
                ok: false,
                status: response.status,
                contentType: contentType || undefined,
                error: `HTTP ${response.status} ${response.statusText}`,
            };
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        const byteSize = buffer.byteLength;
        if (contentType &&
            !IMAGE_CONTENT_TYPES.some((t) => contentType.startsWith(t)) &&
            !contentType.startsWith("application/octet-stream")) {
            return {
                url,
                ok: false,
                status: response.status,
                contentType,
                byteSize,
                error: `Non-image content-type: ${contentType}`,
            };
        }
        const dims = readImageDimensions(buffer);
        if (!dims) {
            return {
                url,
                ok: false,
                status: response.status,
                contentType: contentType || undefined,
                byteSize,
                error: "Could not determine image dimensions (unsupported or corrupt image)",
            };
        }
        const aspectRatio = dims.height > 0
            ? Math.round((dims.width / dims.height) * 1000) / 1000
            : undefined;
        return {
            url,
            ok: true,
            status: response.status,
            contentType: contentType || dims.format,
            byteSize,
            width: dims.width,
            height: dims.height,
            aspectRatio,
            format: dims.format,
        };
    }
    catch (err) {
        const message = err instanceof Error
            ? err.name === "AbortError"
                ? "Request timed out"
                : err.message
            : String(err);
        return {
            url,
            ok: false,
            error: message,
        };
    }
    finally {
        clearTimeout(timer);
    }
}
export function readImageDimensions(buffer) {
    if (buffer.length < 10)
        return null;
    // PNG
    if (buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47) {
        if (buffer.length < 24)
            return null;
        return {
            width: buffer.readUInt32BE(16),
            height: buffer.readUInt32BE(20),
            format: "image/png",
        };
    }
    // GIF
    if (buffer[0] === 0x47 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46) {
        return {
            width: buffer.readUInt16LE(6),
            height: buffer.readUInt16LE(8),
            format: "image/gif",
        };
    }
    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
        const jpeg = readJpegDimensions(buffer);
        if (jpeg)
            return { ...jpeg, format: "image/jpeg" };
    }
    // WebP (RIFF....WEBP)
    if (buffer.length >= 16 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP") {
        const webp = readWebpDimensions(buffer);
        if (webp)
            return { ...webp, format: "image/webp" };
    }
    // SVG
    const head = buffer.subarray(0, Math.min(buffer.length, 4096)).toString("utf8");
    if (/^\s*(<\?xml|<!DOCTYPE\s+svg|<svg\b)/i.test(head)) {
        const svg = readSvgDimensions(head);
        if (svg)
            return { ...svg, format: "image/svg+xml" };
    }
    return null;
}
function readJpegDimensions(buffer) {
    let offset = 2;
    while (offset < buffer.length - 1) {
        // Skip fill bytes (0xFF padding before a marker).
        if (buffer[offset] !== 0xff) {
            offset += 1;
            continue;
        }
        while (offset < buffer.length - 1 && buffer[offset + 1] === 0xff) {
            offset += 1;
        }
        if (offset >= buffer.length - 1)
            break;
        const marker = buffer[offset + 1];
        // Standalone markers without a length field.
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
            offset += 2;
            continue;
        }
        // Entropy-coded data start — give up looking for SOF.
        if (marker === 0xda) {
            return null;
        }
        // SOF0 / SOF1 / SOF2 / SOF3 (baseline / extended / progressive / lossless)
        if (marker >= 0xc0 && marker <= 0xc3) {
            if (offset + 8 >= buffer.length)
                return null;
            const height = buffer.readUInt16BE(offset + 5);
            const width = buffer.readUInt16BE(offset + 7);
            if (width > 0 && height > 0)
                return { width, height };
            return null;
        }
        if (offset + 3 >= buffer.length)
            return null;
        const length = buffer.readUInt16BE(offset + 2);
        // Segment length includes the 2 length bytes; values < 2 are corrupt.
        if (length < 2)
            return null;
        offset += 2 + length;
    }
    return null;
}
function readWebpDimensions(buffer) {
    const chunk = buffer.toString("ascii", 12, 16);
    if (chunk === "VP8X" && buffer.length >= 30) {
        const width = 1 + buffer.readUIntLE(24, 3);
        const height = 1 + buffer.readUIntLE(27, 3);
        return { width, height };
    }
    if (chunk === "VP8 " && buffer.length >= 30) {
        // Lossy bitstream: start code 0x9d 0x01 0x2a at offset 23
        if (buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
            const width = buffer.readUInt16LE(26) & 0x3fff;
            const height = buffer.readUInt16LE(28) & 0x3fff;
            return { width, height };
        }
    }
    if (chunk === "VP8L" && buffer.length >= 25) {
        // Lossless: signature 0x2f at byte 20
        if (buffer[20] === 0x2f) {
            const bits = buffer.readUInt32LE(21);
            const width = (bits & 0x3fff) + 1;
            const height = ((bits >> 14) & 0x3fff) + 1;
            return { width, height };
        }
    }
    return null;
}
function readSvgDimensions(text) {
    const widthAttr = text.match(/\bwidth\s*=\s*["']?\s*([^"'\s>]+)/i);
    const heightAttr = text.match(/\bheight\s*=\s*["']?\s*([^"'\s>]+)/i);
    const width = widthAttr ? parseSvgLength(widthAttr[1]) : undefined;
    const height = heightAttr ? parseSvgLength(heightAttr[1]) : undefined;
    if (width !== undefined && height !== undefined) {
        return { width, height };
    }
    const viewBox = text.match(/\bviewBox\s*=\s*["']?\s*([0-9.\s,-]+)/i);
    if (viewBox) {
        const parts = viewBox[1].trim().split(/[\s,]+/).map(Number.parseFloat);
        if (parts.length >= 4 && parts[2] > 0 && parts[3] > 0) {
            return { width: parts[2], height: parts[3] };
        }
    }
    return null;
}
/** Accept unitless or px lengths; reject % and other relative units. */
function parseSvgLength(raw) {
    const m = raw.trim().match(/^([0-9]*\.?[0-9]+)\s*(px)?$/i);
    if (!m)
        return undefined;
    const n = Number.parseFloat(m[1]);
    return Number.isFinite(n) && n > 0 ? n : undefined;
}
export function formatBytes(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
export function formatAspectRatio(ratio) {
    if (ratio === undefined)
        return "n/a";
    return `${ratio.toFixed(2)}:1`;
}
//# sourceMappingURL=probe-image.js.map