import { isLocalHost } from "./normalize-url.js";
export async function fetchHtml(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, {
            redirect: "follow",
            signal: controller.signal,
            headers: {
                Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
                "User-Agent": "og-preview/1.0 (+https://github.com/FunkyBeatz/og-preview-cli)",
            },
        });
        const contentType = response.headers.get("content-type") ?? "";
        if (!contentType.includes("text/html") &&
            !contentType.includes("application/xhtml") &&
            !contentType.includes("text/plain") &&
            contentType !== "") {
            // Still try to read — some servers omit content-type
        }
        if (!response.ok) {
            throw new Error(`Failed to fetch ${url}: HTTP ${response.status} ${response.statusText}`);
        }
        const html = await response.text();
        return {
            html,
            finalUrl: response.url || url,
            status: response.status,
        };
    }
    catch (err) {
        throw wrapFetchError(url, err);
    }
    finally {
        clearTimeout(timer);
    }
}
function wrapFetchError(url, err) {
    const message = err instanceof Error ? err.message : String(err);
    let hostname = "";
    try {
        hostname = new URL(url).hostname;
    }
    catch {
        /* ignore */
    }
    if (message.includes("abort") ||
        (err instanceof Error && err.name === "AbortError")) {
        return new Error(`Request timed out fetching ${url}`);
    }
    if (isLocalHost(hostname) &&
        (message.includes("ECONNREFUSED") ||
            message.includes("fetch failed") ||
            message.includes("ENOTFOUND") ||
            message.includes("ECONNRESET"))) {
        return new Error(`Could not reach ${url}. Is your local development server running?`);
    }
    if (message.includes("ECONNREFUSED") || message.includes("fetch failed")) {
        return new Error(`Could not reach ${url}: ${message}`);
    }
    return err instanceof Error ? err : new Error(message);
}
//# sourceMappingURL=fetch-html.js.map