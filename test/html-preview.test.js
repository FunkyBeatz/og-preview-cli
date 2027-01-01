import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import {
  buildHtmlPreview,
  buildOpenBrowserCommand,
  sanitizeHttpUrl,
  WINDOWS_OPEN_URL_ENV,
} from "../dist/html-preview.js";

function previewFixture(overrides = {}) {
  return {
    input: "https://evil.example/",
    finalUrl: "https://evil.example/page",
    metadata: {
      finalUrl: "https://evil.example/",
      og: {},
      twitter: {},
      html: {},
    },
    images: {},
    previews: [
      {
        platform: "x",
        title: `<img src=x onerror=alert(1)>`,
        titleTruncated: false,
        description: `</p><script>alert(2)</script><p>`,
        descriptionTruncated: false,
        domain: `"><img src=x onerror=alert(3)>`,
        cardType: `summary`,
        imageUrl: "javascript:alert(5)",
        image: {
          url: "javascript:alert(5)",
          ok: true,
          width: 1200,
          height: 630,
          aspectRatio: 1.91,
          byteSize: 100,
        },
        ...overrides.preview,
      },
    ],
    diagnostics: [
      {
        code: "x",
        severity: "error",
        message: `<script>alert(7)</script>`,
        platform: "all",
      },
    ],
  };
}

describe("buildHtmlPreview XSS safety", () => {
  it("escapes HTML in text fields", () => {
    const html = buildHtmlPreview(previewFixture());
    assert.equal(html.includes("<script>alert(2)</script>"), false);
    assert.equal(html.includes("<script>alert(7)</script>"), false);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /&lt;img src=x/);
  });

  it("blocks javascript: and data: image URLs", () => {
    const html = buildHtmlPreview(previewFixture());
    assert.equal(/src="javascript:/i.test(html), false);
    assert.match(html, /blocked non-http\(s\) image URL/);

    const dataHtml = buildHtmlPreview(
      previewFixture({
        preview: {
          imageUrl: "data:text/html,<script>alert(1)</script>",
          image: {
            url: "data:...",
            ok: true,
            width: 1,
            height: 1,
            aspectRatio: 1,
            byteSize: 1,
          },
        },
      }),
    );
    assert.equal(/src="data:/i.test(dataHtml), false);
  });

  it("allows http(s) image URLs and neutralizes attribute breakouts", () => {
    const html = buildHtmlPreview(
      previewFixture({
        preview: {
          imageUrl: `https://evil.example/img.png" onerror="alert(6)`,
          image: {
            url: "https://evil.example/img.png",
            ok: true,
            width: 1,
            height: 1,
            aspectRatio: 1,
            byteSize: 1,
          },
        },
      }),
    );
    // URL() percent-encodes the quote; raw onerror= breakout must not appear.
    assert.equal(html.includes('onerror="alert(6)"'), false);
    assert.match(html, /src="https:\/\/evil\.example\/img\.png%22/);
  });
});

describe("sanitizeHttpUrl", () => {
  it("allows only http and https", () => {
    assert.equal(
      sanitizeHttpUrl("https://example.com/a.png"),
      "https://example.com/a.png",
    );
    assert.equal(sanitizeHttpUrl("javascript:alert(1)"), undefined);
    assert.equal(sanitizeHttpUrl("data:image/png;base64,xx"), undefined);
    assert.equal(sanitizeHttpUrl("file:///etc/passwd"), undefined);
  });
});

describe("buildOpenBrowserCommand injection safety", () => {
  const maliciousWindows = String.raw`C:\tmp\$(calc).html`;
  const maliciousUnix = "a$(whoami)b.html";

  it("Windows keeps the path out of -Command text and only in env", () => {
    const cmd = buildOpenBrowserCommand("win32", maliciousWindows);
    const fileUrl = pathToFileURL(maliciousWindows).href;
    const commandText = cmd.args.join(" ");

    assert.equal(cmd.file, "powershell.exe");
    assert.equal(cmd.args.includes("-Command"), true);
    assert.equal(commandText.includes(maliciousWindows), false);
    assert.equal(commandText.includes("$(calc)"), false);
    assert.equal(commandText.includes(fileUrl), false);
    assert.match(
      commandText,
      new RegExp(`Start-Process -FilePath \\$env:${WINDOWS_OPEN_URL_ENV}`),
    );
    assert.deepEqual(cmd.env, { [WINDOWS_OPEN_URL_ENV]: fileUrl });
  });

  it("macOS and Linux pass the URL only via argv (no shell, no env)", () => {
    for (const platform of ["darwin", "linux"]) {
      const cmd = buildOpenBrowserCommand(platform, maliciousUnix);
      const fileUrl = pathToFileURL(maliciousUnix).href;
      assert.equal(cmd.env, undefined);
      assert.deepEqual(cmd.args, [fileUrl]);
      assert.equal(cmd.file, platform === "darwin" ? "open" : "xdg-open");
    }
  });
});
