import { buildDiagnostics } from "./diagnostics.js";
import { fetchHtml } from "./fetch-html.js";
import { normalizeUrl } from "./normalize-url.js";
import { parseMetadata, effectiveImageUrl } from "./parse-meta.js";
import { buildPreviews, selectPlatforms } from "./preview.js";
import { probeImage } from "./probe-image.js";
import type { ImageProbe, Platform, PreviewResult } from "./types.js";

export interface RunOptions {
  target: string;
  platform?: Platform;
  timeout?: number;
}

/**
 * Fetch a URL, extract metadata, probe images, and build platform previews.
 */
export async function runPreview(options: RunOptions): Promise<PreviewResult> {
  const timeout = options.timeout ?? 10_000;
  const input = options.target;
  const url = normalizeUrl(input);
  const platforms = selectPlatforms(options.platform);

  const { html, finalUrl } = await fetchHtml(url, timeout);
  const metadata = parseMetadata(html, finalUrl);

  const ogUrl = metadata.og.image;
  const twitterUrl = metadata.twitter.image;

  const images: { og?: ImageProbe; twitter?: ImageProbe } = {};

  const probes: Promise<void>[] = [];
  if (ogUrl) {
    probes.push(
      probeImage(ogUrl, timeout).then((r) => {
        images.og = r;
      }),
    );
  }
  if (twitterUrl && twitterUrl !== ogUrl) {
    probes.push(
      probeImage(twitterUrl, timeout).then((r) => {
        images.twitter = r;
      }),
    );
  }
  await Promise.all(probes);

  if (twitterUrl && twitterUrl === ogUrl && images.og) {
    images.twitter = { ...images.og };
  }

  // Ensure at least the effective image is probed when only one tag exists
  const effective = effectiveImageUrl(metadata, "og");
  if (effective && !images.og && !images.twitter) {
    images.og = await probeImage(effective, timeout);
  }

  const previews = buildPreviews(metadata, images, platforms);
  const diagnostics = buildDiagnostics(metadata, images, platforms);

  return {
    input,
    finalUrl,
    metadata,
    images,
    previews,
    diagnostics,
  };
}
