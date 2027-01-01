export { VERSION, DEFAULT_TIMEOUT_MS, PLATFORM_LIMITS, PLATFORMS } from "./constants.js";
export { normalizeUrl, isLocalHost, extractDomain } from "./normalize-url.js";
export { fetchHtml } from "./fetch-html.js";
export {
  parseMetadata,
  resolveUrl,
  effectiveTitle,
  effectiveDescription,
  effectiveImageUrl,
} from "./parse-meta.js";
export {
  probeImage,
  readImageDimensions,
  formatBytes,
  formatAspectRatio,
} from "./probe-image.js";
export { buildDiagnostics, hasIssues, truncate } from "./diagnostics.js";
export { buildPreviews, renderTerminal, selectPlatforms } from "./preview.js";
export {
  buildHtmlPreview,
  writeHtmlPreview,
  sanitizeHttpUrl,
  buildOpenBrowserCommand,
  WINDOWS_OPEN_URL_ENV,
  openInBrowser,
} from "./html-preview.js";
export type { OpenBrowserCommand } from "./html-preview.js";
export { runPreview } from "./run.js";
export { parseArgs, usage } from "./args.js";
export type {
  Platform,
  Severity,
  Diagnostic,
  ImageProbe,
  ExtractedMetadata,
  EffectivePreview,
  PreviewResult,
  CliOptions,
} from "./types.js";
