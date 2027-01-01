import type { Platform } from "./types.js";
/** Platform text/image limits and recommendations. */
export declare const PLATFORM_LIMITS: {
    readonly x: {
        readonly titleMax: 70;
        readonly descriptionMax: 200;
        readonly recommendedWidth: 1200;
        readonly recommendedHeight: 630;
        readonly minWidth: 300;
        readonly minHeight: 157;
        readonly aspectRatio: 1.91;
        readonly aspectTolerance: 0.15;
        readonly maxBytes: number;
        readonly validCards: readonly ["summary", "summary_large_image", "app", "player"];
        readonly preferredCard: "summary_large_image";
    };
    readonly discord: {
        readonly titleMax: 70;
        readonly descriptionMax: 300;
        readonly recommendedWidth: 1200;
        readonly recommendedHeight: 630;
        readonly minWidth: 300;
        readonly minHeight: 157;
        readonly aspectRatio: 1.91;
        readonly aspectTolerance: 0.2;
        readonly maxBytes: number;
    };
    readonly linkedin: {
        readonly titleMax: 200;
        readonly descriptionMax: 300;
        readonly recommendedWidth: 1200;
        readonly recommendedHeight: 627;
        readonly minWidth: 1200;
        readonly minHeight: 627;
        readonly aspectRatio: 1.91;
        readonly aspectTolerance: 0.15;
        readonly maxBytes: number;
    };
};
export declare const DEFAULT_TIMEOUT_MS = 10000;
export declare const PLATFORMS: Platform[];
export declare const VERSION = "1.0.0";
//# sourceMappingURL=constants.d.ts.map