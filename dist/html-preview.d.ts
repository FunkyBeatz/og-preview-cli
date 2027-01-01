import type { PreviewResult } from "./types.js";
/**
 * Generate a self-contained HTML file showing X, Discord, and LinkedIn cards.
 */
export declare function buildHtmlPreview(result: PreviewResult): string;
/** Only allow http(s) image URLs in the HTML preview (blocks javascript:/data: XSS). */
export declare function sanitizeHttpUrl(value: string | undefined): string | undefined;
export declare function writeHtmlPreview(result: PreviewResult, filePath?: string): Promise<string>;
/**
 * Open a local file in the default browser without a shell.
 * Uses execFile + pathToFileURL / PowerShell so paths cannot inject commands.
 */
export declare function openInBrowser(filePath: string): Promise<void>;
//# sourceMappingURL=html-preview.d.ts.map