export type Platform = "x" | "discord" | "linkedin";
export type Severity = "error" | "warn" | "ok";
export interface Diagnostic {
    code: string;
    severity: Severity;
    message: string;
    platform?: Platform | "all";
}
export interface ImageProbe {
    url: string;
    ok: boolean;
    status?: number;
    contentType?: string;
    byteSize?: number;
    width?: number;
    height?: number;
    aspectRatio?: number;
    format?: string;
    error?: string;
}
export interface ExtractedMetadata {
    finalUrl: string;
    og: {
        title?: string;
        description?: string;
        image?: string;
        imageWidth?: number;
        imageHeight?: number;
        imageAlt?: string;
        url?: string;
        type?: string;
        siteName?: string;
    };
    twitter: {
        card?: string;
        title?: string;
        description?: string;
        image?: string;
        site?: string;
        creator?: string;
    };
    html: {
        title?: string;
        description?: string;
        canonical?: string;
    };
}
export interface EffectivePreview {
    platform: Platform;
    title: string;
    titleTruncated: boolean;
    description: string;
    descriptionTruncated: boolean;
    domain: string;
    cardType: string;
    image?: ImageProbe;
    imageUrl?: string;
}
export interface PreviewResult {
    input: string;
    finalUrl: string;
    metadata: ExtractedMetadata;
    images: {
        og?: ImageProbe;
        twitter?: ImageProbe;
    };
    previews: EffectivePreview[];
    diagnostics: Diagnostic[];
}
export interface CliOptions {
    target: string;
    platform?: Platform;
    json: boolean;
    strict: boolean;
    html: boolean | string;
    open: boolean;
    timeout: number;
    help: boolean;
    version: boolean;
}
//# sourceMappingURL=types.d.ts.map