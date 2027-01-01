import type { Platform, PreviewResult } from "./types.js";
export interface RunOptions {
    target: string;
    platform?: Platform;
    timeout?: number;
}
/**
 * Fetch a URL, extract metadata, probe images, and build platform previews.
 */
export declare function runPreview(options: RunOptions): Promise<PreviewResult>;
//# sourceMappingURL=run.d.ts.map