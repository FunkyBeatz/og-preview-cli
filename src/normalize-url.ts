/**
 * Normalize CLI target strings into absolute http(s) URLs.
 *
 * Accepts:
 * - https://example.com
 * - localhost:3000 / 127.0.0.1:8080
 * - :3000  → http://localhost:3000
 * - example.com (assumes https)
 */
export function normalizeUrl(input: string): string {
  const raw = input.trim();
  if (!raw) {
    throw new Error("URL is required. Example: og-preview localhost:3000");
  }

  // Port shorthand: :3000
  if (/^:\d{1,5}$/.test(raw)) {
    return validateAbsolute(`http://localhost${raw}`);
  }

  // Already absolute
  if (/^https?:\/\//i.test(raw)) {
    return validateAbsolute(raw);
  }

  // localhost / 127.0.0.1 (optionally with path)
  if (/^(localhost|127\.0\.0\.1)(:\d{1,5})?(\/.*)?$/i.test(raw)) {
    return validateAbsolute(`http://${raw}`);
  }

  // Bare host or host:port
  if (/^[a-z0-9.-]+(:\d{1,5})?(\/.*)?$/i.test(raw)) {
    return validateAbsolute(`https://${raw}`);
  }

  throw new Error(
    `Invalid URL "${input}". Try a full URL, localhost:3000, or :3000.`,
  );
}

function validateAbsolute(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid URL "${url}".`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol "${parsed.protocol}". Use http or https.`);
  }

  return parsed.href;
}

export function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host === "::1"
  );
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
}
