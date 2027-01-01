import type { ExtractedMetadata } from "./types.js";
/**
 * Extract Open Graph, Twitter Card, and HTML fallback metadata from HTML.
 */
export declare function parseMetadata(html: string, finalUrl: string): ExtractedMetadata;
export declare function resolveUrl(value: string | undefined, base: string): string | undefined;
/** Effective title/description used by social platforms. */
export declare function effectiveTitle(meta: ExtractedMetadata): string;
export declare function effectiveDescription(meta: ExtractedMetadata): string;
export declare function effectiveImageUrl(meta: ExtractedMetadata, prefer?: "og" | "twitter"): string | undefined;
//# sourceMappingURL=parse-meta.d.ts.map