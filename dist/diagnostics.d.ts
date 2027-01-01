import type { Diagnostic, ExtractedMetadata, ImageProbe, Platform } from "./types.js";
export declare function buildDiagnostics(meta: ExtractedMetadata, images: {
    og?: ImageProbe;
    twitter?: ImageProbe;
}, platforms: Platform[]): Diagnostic[];
export declare function hasIssues(diagnostics: Diagnostic[]): boolean;
export declare function truncate(text: string, max: number): {
    text: string;
    truncated: boolean;
};
//# sourceMappingURL=diagnostics.d.ts.map