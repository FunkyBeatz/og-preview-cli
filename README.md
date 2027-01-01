# og-preview

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/FunkyBeatz/og-preview-cli/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FunkyBeatz/og-preview-cli/actions/workflows/ci.yml?query=branch%3Amain)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![Zero deps](https://img.shields.io/badge/deps-0-success)](package.json)

**See how your link will look on X, Discord, and LinkedIn before you ship.**

Paste a URL (even `localhost`) and get a terminal preview of your share card plus clear warnings about missing tags, bad images, or text that will get cut off. No browser automation, no heavy image libraries, and nothing leaves your machine except the HTTP requests you ask for.

## Paste this in your terminal

```bash
npx github:FunkyBeatz/og-preview-cli localhost:3000
npx github:FunkyBeatz/og-preview-cli https://example.com --platform x
```

No install needed. Requires Node.js 18+ and git (first run clones the repo and may take a bit longer).

## What you need

- **Node.js 18 or newer** (see `engines` in `package.json`).
- **git** installed and on your PATH. `npx github:...` clones this repo.
- **A page to check**: a public URL, or a local app already running (for example `localhost:3000` or `localhost:5173`).
- **Nothing else.** No `npm install` beforehand, no account, no API key.
- **Internet** is needed for the first `npx github:` download, for checking public URLs, and for probing remote `og:image` hosts. After the first download, checking a localhost page whose images are also local works offline.

## Try it in 30 seconds

No local server required. From any folder:

```bash
npx github:FunkyBeatz/og-preview-cli https://github.com --platform x
```

Real output (trimmed; GitHub's tags can change over time):

```
og-preview → https://github.com/

┌─ X (Twitter) ─────────────────────────────────────
│ Title  GitHub · Change is constant. GitHub keeps you ahead. · GitHub
│ Desc   Join the world's most widely adopted, AI-powered developer platform where millions of developers, businesses, and the largest open source community build software that advances humanity.
│ Domain github.com
│ Card   summary_large_image
│ Image  OK 1200×630 (1.91:1), 123.6 KB
│ ✓ No issues for this platform
└──────────────────────────────────────────────────

Diagnostics
  ✓ X title length OK (61/70)
  ✓ X description length OK (186/200)
  ✓ X image aspect ratio OK (1.91:1)
```

## When you need this

- You just shipped a landing page and the Slack/Discord/X preview is blank, wrong, or still showing yesterday's title.
- You are building on `localhost` and want to check Open Graph tags without deploying first.
- You keep guessing at image size (is 1200x630 actually there?) and title length until a social crawl proves you wrong.

## What you will see

```
og-preview → http://localhost:3000/

┌─ X (Twitter) ─────────────────────────────────
│ Title  My Product Launch
│ Desc   Ship faster with clearer previews…
│ Domain localhost
│ Card   summary_large_image
│ Image  OK 1200×630 (1.91:1), 184.2 KB
│ ! og:image points to localhost - social crawlers need a public URL in production
└──────────────────────────────────────────────────

Diagnostics
  ! og:image points to localhost - social crawlers need a public URL in production
  ✓ X title length OK (18/70)
```

By default you also get Discord and LinkedIn cards in the same run.

## The only 3 commands you need

| What you want | Command |
| --- | --- |
| Preview my local app | `npx github:FunkyBeatz/og-preview-cli localhost:3000` |
| Check one platform only | `npx github:FunkyBeatz/og-preview-cli https://example.com --platform x` |
| Open a visual HTML preview | `npx github:FunkyBeatz/og-preview-cli localhost:3000 --html --open` |

## Is it safe?

- **100% local.** Runs on your machine; it only fetches the URL you pass (and that page's image URLs).
- **No Puppeteer / Sharp bloat.** Zero runtime dependencies; image size comes from PNG / JPEG / GIF / WebP / SVG headers.
- **No login or tracking.** No accounts, no telemetry, no cloud service.

## If something goes wrong

| What happened | Quick fix |
| --- | --- |
| `npx: command not found` | Install [Node.js 18+](https://nodejs.org), then reopen your terminal and retry. |
| `git: command not found` / clone fails / Windows `'git' is not recognized...` | Install [git](https://git-scm.com), reopen the terminal so it is on PATH, then retry. `npx github:` clones the repo. |
| PowerShell: `running scripts is disabled on this system` (loads `npx.ps1`) | Run once for your user: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. Or call `npx.cmd` instead of `npx`. |
| PowerShell splits a URL at `&` or mishandles `?` | Quote the URL: `npx github:FunkyBeatz/og-preview-cli "https://example.com/page?utm=1&ref=2"`. |
| `npx og-preview` runs a different tool (`start` / "OG preview server"), not this CLI | The npm name `og-preview` belongs to another package. Use `npx github:FunkyBeatz/og-preview-cli`. |
| `npm error No versions available for og-preview-cli` | That looks up the npm registry. This project is GitHub-only: use `npx github:FunkyBeatz/og-preview-cli`. |
| First `npx github:` run is slow | Expected: git clone + npm install. A built `dist/` is committed; later runs reuse the cache. |
| `npm install -g github:...` then `og-preview` is missing / broken | Current npm often symlinks git globals to a temp clone that gets deleted. Prefer `npx github:...`, or see Power user for a pack-based global install. |
| `Error: Could not reach http://localhost:.../. Is your local development server running?` | Start your dev server first, then use the same host and port (`localhost:3000`, `:5173`, etc.). |
| Page loads but tags look empty: `Missing og:image (and twitter:image)`, missing description / `twitter:card` | Add Open Graph (and ideally Twitter Card) meta tags. The CLI still shows `<title>` when present; it does not invent OG fields. |
| `broken_image` / image line `FAIL HTTP 404...` or `localhost_image` warning | Fix a 404/`og:image` URL, or for production use a public image host (localhost images are fine for local checks only). |
| `Error: Request timed out fetching ...` | Raise the limit: `npx github:FunkyBeatz/og-preview-cli localhost:3000 --timeout 30000` (default is `10000` ms). |

<details>
<summary><strong>Power user flags, diagnostics &amp; API (click to expand)</strong></summary>

### URL forms

| Input | Normalized |
| --- | --- |
| `https://example.com` | unchanged |
| `localhost:3000` | `http://localhost:3000` |
| `127.0.0.1:8080` | `http://127.0.0.1:8080` |
| `[::1]:3000` | `http://[::1]:3000` |
| `:3000` | `http://localhost:3000` |
| `example.com` | `https://example.com` |

### Flags

| Flag | Description |
| --- | --- |
| `--platform <x\|discord\|linkedin>` | Show one platform (default: all three) |
| `--json` | Machine-readable JSON (`input`, `finalUrl`, `metadata`, `images`, `previews`, `diagnostics`) |
| `--strict` | Exit `1` if any **error** or **warn** diagnostics (CI-friendly) |
| `--html [file]` | Write a self-contained HTML preview (`og-preview.html` by default) |
| `--open` | Open the HTML preview in your browser (implies `--html`) |
| `--timeout <ms>` | Fetch / image probe timeout (default: `10000`) |
| `--help`, `-h` | Show help |
| `--version`, `-v` | Show version |

### What it checks

- Open Graph: `og:title`, `og:description`, `og:image`, `og:image:width|height|alt`, `og:url`, `og:type`, `og:site_name`
- Twitter Card: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:site`, `twitter:creator`
- HTML fallbacks: `<title>`, `<meta name="description">`, `<link rel="canonical">`
- Relative image URLs resolve against `<base href>` when present, otherwise the **final** page URL after redirects
- Image probe: HTTP status, content-type, byte size, pixel dimensions, aspect ratio

### Diagnostics reference

| Code | Severity | Meaning |
| --- | --- | --- |
| `missing_og_image` | error / warn | No `og:image` (error if twitter image also missing) |
| `missing_twitter_image` | warn | No `twitter:image` (falls back to OG) |
| `missing_title` | error | No title from OG / Twitter / HTML |
| `missing_description` | warn | No description from OG / Twitter / HTML |
| `missing_twitter_card` | warn | No `twitter:card` |
| `invalid_twitter_card` | error | Unknown `twitter:card` value |
| `broken_image` | error | 4xx/5xx, network failure, or non-image content-type |
| `localhost_image` | warn | Image host is `localhost` / `127.0.0.1` / `::1` / `0.0.0.0` / `*.local` |
| `title_truncated` | warn | Title longer than platform limit |
| `description_truncated` | warn | Description longer than platform limit |
| `image_undersized` | warn / error | Below recommended minimum dimensions |
| `image_aspect` | warn | Aspect ratio far from ~1.91:1 (e.g. 1200×630) |
| `image_too_large` | error | Exceeds platform file-size guidance (~5 MB X / LinkedIn, ~8 MB Discord) |

Platform text limits used for truncation warnings:

- **X:** title ~70, description ~200; prefers `summary_large_image` at ~1200×630
- **Discord:** title ~70, description ~300; ~1200×630 embed image
- **LinkedIn:** title ~200, description ~300; prefers ≥1200×627

### JSON mode

```bash
npx github:FunkyBeatz/og-preview-cli localhost:3000 --json
```

### HTML preview

```bash
npx github:FunkyBeatz/og-preview-cli localhost:3000 --html --open
npx github:FunkyBeatz/og-preview-cli localhost:3000 --html cards.html
```

### CI example

```bash
npx github:FunkyBeatz/og-preview-cli https://staging.example.com --strict --json > og-report.json
```

`--strict` exits non-zero when any warning or error is present (including localhost image reminders on local URLs). Point CI at a public staging URL.

### Optional global install

`npx github:...` is the supported path. If you want a permanent `og-preview` on your PATH, pack then install the tarball (avoids an npm bug where `npm install -g github:...` can symlink to a deleted temp clone):

```bash
npm pack github:FunkyBeatz/og-preview-cli
npm install -g ./og-preview-cli-*.tgz
og-preview localhost:3000
```

### Library API

Distributed from GitHub only (the npm name `og-preview` belongs to another package). Install the CLI package, then import by its `package.json` name `og-preview-cli`:

```bash
npm install github:FunkyBeatz/og-preview-cli
```

```js
import { runPreview } from "og-preview-cli";

const result = await runPreview({
  target: "localhost:3000",
  // platform: "x",      // optional: "x" | "discord" | "linkedin"
  // timeout: 10000,     // optional ms
});

console.log(result.finalUrl, result.metadata, result.images, result.previews, result.diagnostics);
```

### Development

```bash
npm install
npm run build
npm test
npm run typecheck
```

</details>

MIT © FunkyBeatz
