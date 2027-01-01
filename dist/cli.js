#!/usr/bin/env node
import { VERSION } from "./constants.js";
import { parseArgs, usage } from "./args.js";
import { hasIssues } from "./diagnostics.js";
import { openInBrowser, writeHtmlPreview } from "./html-preview.js";
import { renderTerminal } from "./preview.js";
import { runPreview } from "./run.js";
async function main() {
    let options;
    try {
        options = parseArgs(process.argv);
    }
    catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        process.exitCode = 1;
        return;
    }
    if (options.help) {
        console.log(usage());
        return;
    }
    if (options.version) {
        console.log(VERSION);
        return;
    }
    if (!options.target) {
        const message = `Missing URL.\n\n${usage()}`;
        if (options.json) {
            console.log(JSON.stringify({ error: "Missing URL" }, null, 2));
        }
        else {
            console.error(message);
        }
        process.exitCode = 1;
        return;
    }
    if (options.open && !options.html) {
        options.html = true;
    }
    try {
        const result = await runPreview({
            target: options.target,
            platform: options.platform,
            timeout: options.timeout,
        });
        if (options.json) {
            console.log(JSON.stringify(result, null, 2));
        }
        else {
            console.log(renderTerminal(result));
        }
        if (options.html) {
            const file = typeof options.html === "string" ? options.html : undefined;
            const outPath = await writeHtmlPreview(result, file);
            if (!options.json) {
                console.log(`\nHTML preview written to ${outPath}`);
            }
            if (options.open) {
                await openInBrowser(outPath);
            }
        }
        if (options.strict && hasIssues(result.diagnostics)) {
            process.exitCode = 1;
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (options.json) {
            console.log(JSON.stringify({
                error: message,
                input: options.target,
            }, null, 2));
        }
        else {
            console.error(`Error: ${message}`);
        }
        process.exitCode = 1;
    }
}
main();
//# sourceMappingURL=cli.js.map