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
export declare function normalizeUrl(input: string): string;
/** True for loopback / link-local style hosts that social crawlers cannot reach. */
export declare function isLocalHost(hostname: string): boolean;
export declare function extractDomain(url: string): string;
//# sourceMappingURL=normalize-url.d.ts.map