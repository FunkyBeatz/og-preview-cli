import type { PreviewResult } from "./types.js";
/**
 * Generate a self-contained HTML file showing X, Discord, and LinkedIn cards.
 */
export declare function buildHtmlPreview(result: PreviewResult): string;
/** Only allow http(s) image URLs in the HTML preview (blocks javascript:/data: XSS). */
export declare function sanitizeHttpUrl(value: string | undefined): string | undefined;
export declare function writeHtmlPreview(result: PreviewResult, filePath?: string): Promise<string>;
/** Env var used on Windows so the file URL never appears in -Command text. */
export declare const WINDOWS_OPEN_URL_ENV = "OG_PREVIEW_OPEN_URL";
export interface OpenBrowserCommand {
    file: string;
    args: string[];
    /** Extra env vars merged into the child process env (Windows only). */
    env?: Record<string, string>;
}
/**
 * Build the execFile invocation used to open a local HTML preview.
 * Pure / side-effect free so security properties can be unit-tested.
 *
 * - darwin / linux: file URL is passed only via argv (no shell).
 * - win32: file URL is passed only via env; PowerShell -Command text is fixed.
 */
export declare function buildOpenBrowserCommand(platform: NodeJS.Platform, filePath: string): OpenBrowserCommand;
/**
 * Open a local file in the default browser without a shell.
 * Uses execFile + pathToFileURL / PowerShell env so paths cannot inject commands.
 */
export declare function openInBrowser(filePath: string): Promise<void>;
//# sourceMappingURL=html-preview.d.ts.map