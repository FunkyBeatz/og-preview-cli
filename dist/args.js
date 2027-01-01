import { DEFAULT_TIMEOUT_MS } from "./constants.js";
export function parseArgs(argv) {
    const args = argv.slice(2);
    const options = {
        target: "",
        json: false,
        strict: false,
        html: false,
        open: false,
        timeout: DEFAULT_TIMEOUT_MS,
        help: false,
        version: false,
    };
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === "--help" || arg === "-h") {
            options.help = true;
            continue;
        }
        if (arg === "--version" || arg === "-v") {
            options.version = true;
            continue;
        }
        if (arg === "--json") {
            options.json = true;
            continue;
        }
        if (arg === "--strict") {
            options.strict = true;
            continue;
        }
        if (arg === "--open") {
            options.open = true;
            continue;
        }
        if (arg === "--html") {
            const next = args[i + 1];
            if (next && !next.startsWith("-")) {
                options.html = next;
                i += 1;
            }
            else {
                options.html = true;
            }
            continue;
        }
        if (arg.startsWith("--html=")) {
            options.html = arg.slice("--html=".length) || true;
            continue;
        }
        if (arg === "--platform") {
            const next = args[++i];
            options.platform = parsePlatform(next);
            continue;
        }
        if (arg.startsWith("--platform=")) {
            options.platform = parsePlatform(arg.slice("--platform=".length));
            continue;
        }
        if (arg === "--timeout") {
            const next = args[++i];
            options.timeout = parseTimeout(next);
            continue;
        }
        if (arg.startsWith("--timeout=")) {
            options.timeout = parseTimeout(arg.slice("--timeout=".length));
            continue;
        }
        if (arg.startsWith("-")) {
            throw new Error(`Unknown option: ${arg}\n\n${usage()}`);
        }
        if (!options.target) {
            options.target = arg;
        }
        else {
            throw new Error(`Unexpected argument: ${arg}\n\n${usage()}`);
        }
    }
    return options;
}
function parsePlatform(value) {
    if (!value || !["x", "discord", "linkedin"].includes(value)) {
        throw new Error(`Invalid --platform value "${value ?? ""}". Use x, discord, or linkedin.`);
    }
    return value;
}
function parseTimeout(value) {
    if (!value || !/^\d+$/.test(value)) {
        throw new Error(`Invalid --timeout value "${value ?? ""}".`);
    }
    const n = Number.parseInt(value, 10);
    if (!Number.isSafeInteger(n) || n <= 0) {
        throw new Error(`Invalid --timeout value "${value}".`);
    }
    return n;
}
export function usage() {
    return `Usage: og-preview <url-or-localhost> [options]

Preview Open Graph and Twitter Card metadata for X, Discord, and LinkedIn.

Arguments:
  <url-or-localhost>   Full URL, localhost:3000, 127.0.0.1:8080, or :3000

Options:
  --platform <x|discord|linkedin>  Show one platform (default: all)
  --json                           Machine-readable JSON output
  --strict                         Exit 1 if any errors or warnings
  --html [file]                    Write self-contained HTML preview
  --open                           Open HTML preview in a browser
  --timeout <ms>                   Fetch timeout (default: ${DEFAULT_TIMEOUT_MS})
  --help, -h                       Show help
  --version, -v                    Show version

Examples:
  npx github:FunkyBeatz/og-preview-cli localhost:3000
  npx github:FunkyBeatz/og-preview-cli https://example.com --platform x
  npx github:FunkyBeatz/og-preview-cli :3000 --json --strict
  npx github:FunkyBeatz/og-preview-cli localhost:5173 --html preview.html --open`;
}
//# sourceMappingURL=args.js.map