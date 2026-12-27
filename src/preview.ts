import { PLATFORM_LIMITS, PLATFORMS } from "./constants.js";
import { truncate } from "./diagnostics.js";
import { extractDomain } from "./normalize-url.js";
import {
  effectiveDescription,
  effectiveImageUrl,
  effectiveTitle,
} from "./parse-meta.js";
import { formatAspectRatio, formatBytes } from "./probe-image.js";
import type {
  Diagnostic,
  EffectivePreview,
  ExtractedMetadata,
  ImageProbe,
  Platform,
  PreviewResult,
} from "./types.js";

export function buildPreviews(
  meta: ExtractedMetadata,
  images: { og?: ImageProbe; twitter?: ImageProbe },
  platforms: Platform[],
): EffectivePreview[] {
  return platforms.map((platform) => buildOne(meta, images, platform));
}

function buildOne(
  meta: ExtractedMetadata,
  images: { og?: ImageProbe; twitter?: ImageProbe },
  platform: Platform,
): EffectivePreview {
  const limits = PLATFORM_LIMITS[platform];
  const rawTitle = effectiveTitle(meta);
  const rawDesc = effectiveDescription(meta);
  const title = truncate(rawTitle, limits.titleMax);
  const description = truncate(rawDesc, limits.descriptionMax);

  const prefer = platform === "x" ? "twitter" : "og";
  const imageUrl = effectiveImageUrl(meta, prefer);
  const image =
    prefer === "twitter"
      ? images.twitter ?? images.og
      : images.og ?? images.twitter;

  const domain = extractDomain(
    meta.og.url ?? meta.html.canonical ?? meta.finalUrl,
  );

  let cardType: string;
  if (platform === "x") {
    cardType = meta.twitter.card ?? "summary_large_image (default)";
  } else if (platform === "discord") {
    cardType = "embed";
  } else {
    cardType = meta.og.type ?? "article";
  }

  return {
    platform,
    title: title.text,
    titleTruncated: title.truncated,
    description: description.text,
    descriptionTruncated: description.truncated,
    domain,
    cardType,
    image,
    imageUrl,
  };
}

const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
};

function colorEnabled(): boolean {
  return Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
}

function c(code: string, text: string): string {
  return colorEnabled() ? `${code}${text}${ANSI.reset}` : text;
}

export function renderTerminal(result: PreviewResult): string {
  const lines: string[] = [];
  lines.push(c(ANSI.bold, `og-preview → ${result.finalUrl}`));
  lines.push("");

  for (const preview of result.previews) {
    lines.push(...renderPlatformBlock(preview, result.diagnostics));
    lines.push("");
  }

  lines.push(c(ANSI.bold, "Diagnostics"));
  lines.push(renderDiagnosticsSummary(result.diagnostics, result.previews.map((p) => p.platform)));
  return lines.join("\n");
}

function renderPlatformBlock(
  preview: EffectivePreview,
  diagnostics: Diagnostic[],
): string[] {
  const label = platformHeading(preview.platform);
  const lines: string[] = [];
  lines.push(c(ANSI.bold + platformColor(preview.platform), `┌─ ${label} ` + "─".repeat(Math.max(0, 48 - label.length))));
  lines.push(`│ ${c(ANSI.bold, "Title")}  ${preview.title}${preview.titleTruncated ? c(ANSI.yellow, " [truncated]") : ""}`);
  lines.push(
    `│ ${c(ANSI.bold, "Desc")}   ${preview.description || c(ANSI.dim, "(none)")}${preview.descriptionTruncated ? c(ANSI.yellow, " [truncated]") : ""}`,
  );
  lines.push(`│ ${c(ANSI.bold, "Domain")} ${preview.domain}`);
  lines.push(`│ ${c(ANSI.bold, "Card")}   ${preview.cardType}`);
  lines.push(`│ ${c(ANSI.bold, "Image")}  ${formatImageLine(preview)}`);

  const relevant = diagnostics.filter(
    (d) =>
      d.severity !== "ok" &&
      (d.platform === preview.platform || d.platform === "all" || !d.platform),
  );
  if (relevant.length === 0) {
    lines.push(`│ ${c(ANSI.green, "✓")} No issues for this platform`);
  } else {
    for (const d of relevant.slice(0, 6)) {
      lines.push(`│ ${severityIcon(d.severity)} ${d.message}`);
    }
  }
  lines.push(`└${"─".repeat(50)}`);
  return lines;
}

function formatImageLine(preview: EffectivePreview): string {
  if (!preview.imageUrl) return c(ANSI.red, "missing");
  const img = preview.image;
  if (!img) return preview.imageUrl;
  if (!img.ok) {
    return `${c(ANSI.red, "FAIL")} ${img.error ?? "error"}`;
  }
  const dims =
    img.width && img.height
      ? `${img.width}×${img.height} (${formatAspectRatio(img.aspectRatio)})`
      : "dimensions unknown";
  const size = img.byteSize !== undefined ? formatBytes(img.byteSize) : "?";
  return `${c(ANSI.green, "OK")} ${dims}, ${size}`;
}

function renderDiagnosticsSummary(
  diagnostics: Diagnostic[],
  platforms: Platform[],
): string {
  const filtered = diagnostics.filter(
    (d) =>
      !d.platform ||
      d.platform === "all" ||
      platforms.includes(d.platform as Platform),
  );
  if (filtered.length === 0) {
    return c(ANSI.green, "  ✓ All clear");
  }

  const errors = filtered.filter((d) => d.severity === "error");
  const warns = filtered.filter((d) => d.severity === "warn");
  const oks = filtered.filter((d) => d.severity === "ok");

  const lines: string[] = [];
  for (const d of [...errors, ...warns]) {
    lines.push(`  ${severityIcon(d.severity)} ${d.message}`);
  }
  if (oks.length > 0 && errors.length === 0 && warns.length === 0) {
    for (const d of oks) {
      lines.push(`  ${severityIcon(d.severity)} ${d.message}`);
    }
  } else if (oks.length > 0) {
    lines.push(c(ANSI.dim, `  … ${oks.length} OK check(s)`));
  }
  return lines.join("\n");
}

function severityIcon(severity: Diagnostic["severity"]): string {
  switch (severity) {
    case "error":
      return c(ANSI.red, "✗");
    case "warn":
      return c(ANSI.yellow, "!");
    case "ok":
      return c(ANSI.green, "✓");
  }
}

function platformHeading(platform: Platform): string {
  switch (platform) {
    case "x":
      return "X (Twitter)";
    case "discord":
      return "Discord";
    case "linkedin":
      return "LinkedIn";
  }
}

function platformColor(platform: Platform): string {
  switch (platform) {
    case "x":
      return ANSI.cyan;
    case "discord":
      return ANSI.magenta;
    case "linkedin":
      return ANSI.blue;
  }
}

export function selectPlatforms(platform?: Platform): Platform[] {
  if (!platform) return [...PLATFORMS];
  return [platform];
}
