/** Platform text/image limits and recommendations. */
export const PLATFORM_LIMITS = {
    x: {
        titleMax: 70,
        descriptionMax: 200,
        recommendedWidth: 1200,
        recommendedHeight: 630,
        minWidth: 300,
        minHeight: 157,
        aspectRatio: 1.91,
        aspectTolerance: 0.15,
        maxBytes: 5 * 1024 * 1024,
        validCards: ["summary", "summary_large_image", "app", "player"],
        preferredCard: "summary_large_image",
    },
    discord: {
        titleMax: 70,
        descriptionMax: 300,
        recommendedWidth: 1200,
        recommendedHeight: 630,
        minWidth: 300,
        minHeight: 157,
        aspectRatio: 1.91,
        aspectTolerance: 0.2,
        maxBytes: 8 * 1024 * 1024,
    },
    linkedin: {
        titleMax: 200,
        descriptionMax: 300,
        recommendedWidth: 1200,
        recommendedHeight: 627,
        minWidth: 1200,
        minHeight: 627,
        aspectRatio: 1.91,
        aspectTolerance: 0.15,
        maxBytes: 5 * 1024 * 1024,
    },
};
export const DEFAULT_TIMEOUT_MS = 10_000;
export const PLATFORMS = ["x", "discord", "linkedin"];
export const VERSION = "1.0.0";
//# sourceMappingURL=constants.js.map