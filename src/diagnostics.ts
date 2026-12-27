import { PLATFORM_LIMITS } from "./constants.js";
import { isLocalHost } from "./normalize-url.js";
import {
  effectiveDescription,
  effectiveImageUrl,
  effectiveTitle,
} from "./parse-meta.js";
import type {
  Diagnostic,
  ExtractedMetadata,
  ImageProbe,
  Platform,
} from "./types.js";

export function buildDiagnostics(
  meta: ExtractedMetadata,
  images: { og?: ImageProbe; twitter?: ImageProbe },
  platforms: Platform[],
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const title = effectiveTitle(meta);
  const description = effectiveDescription(meta);

  // Shared metadata checks
  if (!meta.og.image && !meta.twitter.image) {
    diagnostics.push({
      code: "missing_og_image",
      severity: "error",
      message: "Missing og:image (and twitter:image)",
      platform: "all",
    });
  } else {
    if (!meta.og.image) {
      diagnostics.push({
        code: "missing_og_image",
        severity: "warn",
        message: "Missing og:image (falling back to twitter:image)",
        platform: "all",
      });
    }
    if (!meta.twitter.image && platforms.includes("x")) {
      diagnostics.push({
        code: "missing_twitter_image",
        severity: "warn",
        message: "Missing twitter:image (falling back to og:image)",
        platform: "x",
      });
    }
  }

  if (!meta.og.title && !meta.twitter.title && !meta.html.title) {
    diagnostics.push({
      code: "missing_title",
      severity: "error",
      message: "Missing title (og:title, twitter:title, and <title>)",
      platform: "all",
    });
  }

  if (
    !meta.og.description &&
    !meta.twitter.description &&
    !meta.html.description
  ) {
    diagnostics.push({
      code: "missing_description",
      severity: "warn",
      message:
        "Missing description (og:description, twitter:description, and meta description)",
      platform: "all",
    });
  }

  // Twitter card
  if (platforms.includes("x")) {
    const card = meta.twitter.card;
    if (!card) {
      diagnostics.push({
        code: "missing_twitter_card",
        severity: "warn",
        message:
          'Missing twitter:card (recommended: "summary_large_image")',
        platform: "x",
      });
    } else if (
      !(PLATFORM_LIMITS.x.validCards as readonly string[]).includes(card)
    ) {
      diagnostics.push({
        code: "invalid_twitter_card",
        severity: "error",
        message: `Invalid twitter:card "${card}"`,
        platform: "x",
      });
    }
  }

  // Localhost image warning
  for (const [label, imageUrl] of [
    ["og:image", meta.og.image],
    ["twitter:image", meta.twitter.image],
  ] as const) {
    if (!imageUrl) continue;
    try {
      const host = new URL(imageUrl).hostname;
      if (isLocalHost(host)) {
        diagnostics.push({
          code: "localhost_image",
          severity: "warn",
          message: `${label} points to ${host} — social crawlers need a public URL in production`,
          platform: "all",
        });
      }
    } catch {
      /* ignore */
    }
  }

  // Image probe diagnostics
  for (const [key, probe] of [
    ["og:image", images.og],
    ["twitter:image", images.twitter],
  ] as const) {
    if (!probe) continue;
    if (!probe.ok) {
      diagnostics.push({
        code: "broken_image",
        severity: "error",
        message: `${key} unreachable or invalid: ${probe.error ?? "unknown error"} (${probe.url})`,
        platform: "all",
      });
    }
  }

  // Platform-specific
  for (const platform of platforms) {
    diagnostics.push(
      ...platformTextDiagnostics(platform, title, description),
      ...platformImageDiagnostics(platform, meta, images),
    );
  }

  // Deduplicate identical messages
  return dedupe(diagnostics);
}

function platformTextDiagnostics(
  platform: Platform,
  title: string,
  description: string,
): Diagnostic[] {
  const limits = PLATFORM_LIMITS[platform];
  const out: Diagnostic[] = [];

  if (title === "(no title)") {
    // already covered globally
  } else if (title.length > limits.titleMax) {
    out.push({
      code: "title_truncated",
      severity: "warn",
      message: `${platformLabel(platform)} title will truncate (~${limits.titleMax} chars; got ${title.length})`,
      platform,
    });
  } else if (title.length > 0) {
    out.push({
      code: "title_ok",
      severity: "ok",
      message: `${platformLabel(platform)} title length OK (${title.length}/${limits.titleMax})`,
      platform,
    });
  }

  if (!description) {
    // covered globally
  } else if (description.length > limits.descriptionMax) {
    out.push({
      code: "description_truncated",
      severity: "warn",
      message: `${platformLabel(platform)} description will truncate (~${limits.descriptionMax} chars; got ${description.length})`,
      platform,
    });
  } else {
    out.push({
      code: "description_ok",
      severity: "ok",
      message: `${platformLabel(platform)} description length OK (${description.length}/${limits.descriptionMax})`,
      platform,
    });
  }

  return out;
}

function platformImageDiagnostics(
  platform: Platform,
  meta: ExtractedMetadata,
  images: { og?: ImageProbe; twitter?: ImageProbe },
): Diagnostic[] {
  const limits = PLATFORM_LIMITS[platform];
  const out: Diagnostic[] = [];
  const prefer = platform === "x" ? "twitter" : "og";
  const imageUrl = effectiveImageUrl(meta, prefer);
  if (!imageUrl) return out;

  const probe =
    (prefer === "twitter" ? images.twitter ?? images.og : images.og ?? images.twitter) ??
    undefined;

  if (!probe || !probe.ok) return out;

  if (probe.byteSize !== undefined && probe.byteSize > limits.maxBytes) {
    out.push({
      code: "image_too_large",
      severity: "error",
      message: `${platformLabel(platform)} image exceeds size limit (${formatMb(probe.byteSize)} > ${formatMb(limits.maxBytes)})`,
      platform,
    });
  }

  if (probe.width !== undefined && probe.height !== undefined) {
    if (probe.width < limits.minWidth || probe.height < limits.minHeight) {
      out.push({
        code: "image_undersized",
        severity: platform === "linkedin" ? "error" : "warn",
        message: `${platformLabel(platform)} image under-sized (${probe.width}×${probe.height}; min ~${limits.minWidth}×${limits.minHeight})`,
        platform,
      });
    }

    if (probe.aspectRatio !== undefined) {
      const diff = Math.abs(probe.aspectRatio - limits.aspectRatio);
      if (diff > limits.aspectTolerance) {
        out.push({
          code: "image_aspect",
          severity: "warn",
          message: `${platformLabel(platform)} image aspect ratio ${probe.aspectRatio.toFixed(2)}:1 differs from recommended ~${limits.aspectRatio}:1 (e.g. ${limits.recommendedWidth}×${limits.recommendedHeight})`,
          platform,
        });
      } else {
        out.push({
          code: "image_aspect_ok",
          severity: "ok",
          message: `${platformLabel(platform)} image aspect ratio OK (${probe.aspectRatio.toFixed(2)}:1)`,
          platform,
        });
      }
    }
  }

  return out;
}

function platformLabel(platform: Platform): string {
  switch (platform) {
    case "x":
      return "X";
    case "discord":
      return "Discord";
    case "linkedin":
      return "LinkedIn";
  }
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function dedupe(diagnostics: Diagnostic[]): Diagnostic[] {
  const seen = new Set<string>();
  const out: Diagnostic[] = [];
  for (const d of diagnostics) {
    const key = `${d.code}|${d.severity ?? ""}|${d.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(d);
  }
  return out;
}

export function hasIssues(diagnostics: Diagnostic[]): boolean {
  return diagnostics.some((d) => d.severity === "error" || d.severity === "warn");
}

export function truncate(
  text: string,
  max: number,
): { text: string; truncated: boolean } {
  if (text.length <= max) return { text, truncated: false };
  if (max <= 1) return { text: "…", truncated: true };
  return { text: `${text.slice(0, max - 1)}…`, truncated: true };
}
