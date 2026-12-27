# og-preview

Preview **Open Graph** and **Twitter Card** metadata for **X**, **Discord**, and **LinkedIn** before you deploy — including against `localhost`.

```bash
npx og-preview localhost:3000
npx og-preview https://example.com --platform x
npx og-preview :3000 --json --strict
```

## Why

Social crawlers often disagree about titles, truncation, and image size. `og-preview` fetches your page, resolves relative image URLs, probes real image dimensions (PNG / JPEG / GIF / WebP / SVG headers — no native deps), and prints crisp terminal cards plus actionable diagnostics.

## Install

```bash
# one-shot
npx og-preview <url-or-localhost>

# or globally
npm install -g og-preview
og-preview localhost:5173
```

Requires **Node.js ≥ 18**.

## Usage

```
og-preview <url-or-localhost> [options]
```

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
| `--json` | Machine-readable JSON (metadata, image probe, previews, diagnostics) |
| `--strict` | Exit `1` if any **error** or **warn** diagnostics (CI-friendly) |
| `--html [file]` | Write a self-contained HTML preview (`og-preview.html` by default) |
| `--open` | Open the HTML preview in your browser (implies `--html`) |
| `--timeout <ms>` | Fetch / image probe timeout (default: `10000`) |
| `--help`, `-h` | Show help |
| `--version`, `-v` | Show version |

## Example output

```
og-preview → http://localhost:3000/

┌─ X (Twitter) ─────────────────────────────────
│ Title  My Product Launch
│ Desc   Ship faster with clearer previews…
│ Domain localhost
│ Card   summary_large_image
│ Image  OK 1200×630 (1.91:1), 184.2 KB
│ ! og:image points to localhost — social crawlers need a public URL in production
└──────────────────────────────────────────────────

┌─ Discord ────────────────────────────────────────
│ …
└──────────────────────────────────────────────────

┌─ LinkedIn ───────────────────────────────────────
│ …
└──────────────────────────────────────────────────

Diagnostics
  ! og:image points to localhost — social crawlers need a public URL in production
  ✓ X title length OK (18/70)
  …
```

## What it checks

### Metadata

- Open Graph: `og:title`, `og:description`, `og:image`, `og:image:width|height|alt`, `og:url`, `og:type`, `og:site_name`
- Twitter Card: `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:site`, `twitter:creator`
- HTML fallbacks: `<title>`, `<meta name="description">`, `<link rel="canonical">`
- Relative image URLs resolved against the **final** page URL (after redirects)

### Image probe

For each resolved `og:image` / `twitter:image`:

- HTTP status & reachability (works with localhost)
- `Content-Type` and byte size
- Pixel width × height + aspect ratio from image headers (no Puppeteer / Sharp)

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
| `localhost_image` | warn | Image URL is localhost / 127.0.0.1 / ::1 / 0.0.0.0 / `*.local` (fine locally; not for production crawlers) |
| `title_truncated` | warn | Title longer than platform limit |
| `description_truncated` | warn | Description longer than platform limit |
| `image_undersized` | warn / error | Below recommended minimum dimensions |
| `image_aspect` | warn | Aspect ratio far from ~1.91:1 (e.g. 1200×630) |
| `image_too_large` | error | Exceeds platform file-size guidance (~5 MB X / LinkedIn, ~8 MB Discord) |

Platform text limits used for truncation warnings:

- **X** — title ~70, description ~200; prefers `summary_large_image` at ~1200×630
- **Discord** — title ~70, description ~300; ~1200×630 embed image
- **LinkedIn** — title ~200, description ~300; prefers ≥1200×627

## JSON mode

```bash
npx og-preview localhost:3000 --json
```

Returns `input`, `finalUrl`, `metadata`, `images`, `previews`, and `diagnostics` — suitable for CI scripts and editor integrations.

## HTML preview

```bash
npx og-preview localhost:3000 --html --open
npx og-preview localhost:3000 --html cards.html
```

Writes a dark, self-contained page with side-by-side X / Discord / LinkedIn-style cards and a diagnostics list.

## CI example

```bash
npx og-preview https://staging.example.com --strict --json > og-report.json
```

`--strict` exits non-zero when any warning or error is present (including localhost image reminders on local URLs — point CI at a public staging URL).

## Library API

```js
import { runPreview } from "og-preview";

const result = await runPreview({ target: "localhost:3000" });
console.log(result.diagnostics);
```

## Development

```bash
npm install
npm run build
npm test
npm run typecheck
```

## License

MIT
