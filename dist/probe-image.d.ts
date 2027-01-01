import type { ImageProbe } from "./types.js";
/**
 * Probe an image URL for status, content-type, size, and pixel dimensions.
 * Reads image headers only (PNG/JPEG/GIF/WebP/SVG) — no native deps.
 */
export declare function probeImage(url: string, timeoutMs: number): Promise<ImageProbe>;
interface Dimensions {
    width: number;
    height: number;
    format: string;
}
export declare function readImageDimensions(buffer: Buffer): Dimensions | null;
export declare function formatBytes(bytes: number): string;
export declare function formatAspectRatio(ratio: number | undefined): string;
export {};
//# sourceMappingURL=probe-image.d.ts.map