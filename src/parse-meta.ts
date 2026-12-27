import type { ExtractedMetadata } from "./types.js";

/**
 * Extract Open Graph, Twitter Card, and HTML fallback metadata from HTML.
 */
export function parseMetadata(html: string, finalUrl: string): ExtractedMetadata {
  const cleaned = stripIgnoredRegions(html);
  const metas = collectMetaTags(cleaned);
  const title = extractTitle(cleaned);
  const canonical = extractCanonical(cleaned);
  const baseHref = extractBaseHref(cleaned, finalUrl);
  const resolveAgainst = baseHref ?? finalUrl;

  const ogImage = getProp(metas, "og:image") ?? getProp(metas, "og:image:url");
  const twitterImage =
    getNameOrProp(metas, "twitter:image") ??
    getNameOrProp(metas, "twitter:image:src");

  return {
    finalUrl,
    og: {
      title: getProp(metas, "og:title"),
      description: getProp(metas, "og:description"),
      image: resolveUrl(ogImage, resolveAgainst),
      imageWidth: toInt(getProp(metas, "og:image:width")),
      imageHeight: toInt(getProp(metas, "og:image:height")),
      imageAlt: getProp(metas, "og:image:alt"),
      url: resolveUrl(getProp(metas, "og:url"), resolveAgainst),
      type: getProp(metas, "og:type"),
      siteName: getProp(metas, "og:site_name"),
    },
    twitter: {
      card: getNameOrProp(metas, "twitter:card"),
      title: getNameOrProp(metas, "twitter:title"),
      description: getNameOrProp(metas, "twitter:description"),
      image: resolveUrl(twitterImage, resolveAgainst),
      site: getNameOrProp(metas, "twitter:site"),
      creator: getNameOrProp(metas, "twitter:creator"),
    },
    html: {
      title,
      description: getName(metas, "description"),
      canonical: resolveUrl(canonical, resolveAgainst),
    },
  };
}

interface MetaTag {
  name?: string;
  property?: string;
  content?: string;
}

/** Remove comments / script / style so fake meta strings inside them are ignored. */
function stripIgnoredRegions(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/style>/gi, "");
}

function collectMetaTags(html: string): MetaTag[] {
  const tags: MetaTag[] = [];
  // Allow quoted attribute values to contain `>` (valid in HTML).
  const re = /<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const tag = match[0];
    const name = attr(tag, "name");
    const property = attr(tag, "property");
    const content = attr(tag, "content");
    if (content !== undefined && (name || property)) {
      tags.push({ name, property, content });
    }
  }
  return tags;
}

function attr(tag: string, name: string): string | undefined {
  const re = new RegExp(
    `\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i",
  );
  const m = tag.match(re);
  if (!m) return undefined;
  return decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? "");
}

function extractTitle(html: string): string | undefined {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!m) return undefined;
  const text = decodeHtmlEntities(m[1].replace(/\s+/g, " ").trim());
  return text || undefined;
}

function extractCanonical(html: string): string | undefined {
  const re = /<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const tag = match[0];
    const rel = attr(tag, "rel");
    if (rel && rel.toLowerCase().split(/\s+/).includes("canonical")) {
      return attr(tag, "href");
    }
  }
  return undefined;
}

function extractBaseHref(html: string, finalUrl: string): string | undefined {
  const re = /<base\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const href = attr(match[0], "href");
    if (href) {
      return resolveUrl(href, finalUrl);
    }
  }
  return undefined;
}

function getProp(metas: MetaTag[], property: string): string | undefined {
  const found = metas.find(
    (m) => m.property?.toLowerCase() === property.toLowerCase(),
  );
  return clean(found?.content);
}

function getName(metas: MetaTag[], name: string): string | undefined {
  const found = metas.find((m) => m.name?.toLowerCase() === name.toLowerCase());
  return clean(found?.content);
}

function getNameOrProp(metas: MetaTag[], key: string): string | undefined {
  return getName(metas, key) ?? getProp(metas, key);
}

function clean(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toInt(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : undefined;
}

export function resolveUrl(
  value: string | undefined,
  base: string,
): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value, base).href;
  } catch {
    return value;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return codePointToChar(code) ?? match;
    })
    .replace(/&#(\d+);/g, (match, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return codePointToChar(code) ?? match;
    });
}

/** Avoid RangeError from String.fromCodePoint on hostile / malformed entities. */
function codePointToChar(code: number): string | undefined {
  if (
    !Number.isInteger(code) ||
    code < 0 ||
    code > 0x10ffff ||
    (code >= 0xd800 && code <= 0xdfff)
  ) {
    return undefined;
  }
  try {
    return String.fromCodePoint(code);
  } catch {
    return undefined;
  }
}

/** Effective title/description used by social platforms. */
export function effectiveTitle(meta: ExtractedMetadata): string {
  return (
    meta.og.title ??
    meta.twitter.title ??
    meta.html.title ??
    "(no title)"
  );
}

export function effectiveDescription(meta: ExtractedMetadata): string {
  return (
    meta.og.description ??
    meta.twitter.description ??
    meta.html.description ??
    ""
  );
}

export function effectiveImageUrl(
  meta: ExtractedMetadata,
  prefer: "og" | "twitter" = "og",
): string | undefined {
  if (prefer === "twitter") {
    return meta.twitter.image ?? meta.og.image;
  }
  return meta.og.image ?? meta.twitter.image;
}
