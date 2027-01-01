/**
 * Normalize CLI target strings into absolute http(s) URLs.
 *
 * Accepts:
 * - https://example.com
 * - localhost:3000 / 127.0.0.1:8080
 * - :3000  → http://localhost:3000
 * - [::1]:3000 / ::1
 * - example.com (assumes https)
 */
export function normalizeUrl(input) {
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
    // IPv6 loopback with optional brackets/port/path: [::1], [::1]:3000, ::1
    const ipv6Loopback = parseIpv6Loopback(raw);
    if (ipv6Loopback) {
        return validateAbsolute(ipv6Loopback);
    }
    // localhost / 127.0.0.1 / 0.0.0.0 (optionally with path/query/hash)
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d{1,5})?([/?#].*)?$/i.test(raw)) {
        return validateAbsolute(`http://${raw}`);
    }
    // Bare host or host:port (including *.local)
    if (/^[a-z0-9.-]+(:\d{1,5})?([/?#].*)?$/i.test(raw)) {
        return validateAbsolute(`https://${raw}`);
    }
    throw new Error(`Invalid URL "${input}". Try a full URL, localhost:3000, or :3000.`);
}
function parseIpv6Loopback(raw) {
    // [::1], [::1]:3000, [::1]/path
    const bracketed = raw.match(/^\[::1\](?::(\d{1,5}))?([/?#].*)?$/i);
    if (bracketed) {
        const port = bracketed[1] ? `:${bracketed[1]}` : "";
        const rest = bracketed[2] ?? "";
        return `http://[::1]${port}${rest}`;
    }
    // Bare ::1 (no port — ::1:3000 is ambiguous without brackets)
    if (/^::1([/?#].*)?$/i.test(raw)) {
        return `http://[::1]${raw.slice(3)}`;
    }
    return undefined;
}
function validateAbsolute(url) {
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        throw new Error(`Invalid URL "${url}".`);
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error(`Unsupported protocol "${parsed.protocol}". Use http or https.`);
    }
    return parsed.href;
}
/** True for loopback / link-local style hosts that social crawlers cannot reach. */
export function isLocalHost(hostname) {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return (host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        host === "0.0.0.0" ||
        host.endsWith(".local"));
}
export function extractDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./i, "");
    }
    catch {
        return url;
    }
}
//# sourceMappingURL=normalize-url.js.map