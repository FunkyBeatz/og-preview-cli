import type { EffectivePreview, ExtractedMetadata, ImageProbe, Platform, PreviewResult } from "./types.js";
export declare function buildPreviews(meta: ExtractedMetadata, images: {
    og?: ImageProbe;
    twitter?: ImageProbe;
}, platforms: Platform[]): EffectivePreview[];
export declare function renderTerminal(result: PreviewResult): string;
export declare function selectPlatforms(platform?: Platform): Platform[];
//# sourceMappingURL=preview.d.ts.map