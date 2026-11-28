# VaksKit MCP Server & AI Agent Plugin

A **100% free, local MCP server** (no API keys, no paid backend, no headless browser required) that lets **Claude, Gemini, Antigravity, Cursor, and other MCP-compatible agents** extract clean website data, read documentation section-by-section, and run on-page SEO + AI-readiness audits while saving **80–95% of context tokens**.

Built on the exact same core extraction, Markdown cleaning, and SEO scoring engine as the [VaksKit Chrome Extension](../README.md).

---

## Why Use VaksKit MCP?

Fetching raw web pages with `curl`, `fetch`, or generic scrapers dumps 30,000–120,000+ tokens of scripts, CSS classes, inline SVGs, navbars, cookie banners, and duplicated carousels into your AI agent's context window.

VaksKit cleans and structures pages **locally on your machine** before a single token reaches your LLM:

- **Defuddle + VaksKit cleaning:** strips navigation chrome, footers, scripts, hidden nodes, duplicated carousel runs, and verbose Next.js/Vercel image proxy URLs.
- **Outline-first reading:** inspect headings and per-section token costs in ~150–300 tokens, then fetch *only* the section you need.
- **`/llms.txt` detection:** automatically checks for `/llms.txt`, `/llms-full.txt`, `/robots.txt`, and `/sitemap.xml` (filtering out SPA HTML fallbacks).
- **Live token telemetry:** every tool call reports `rawHtmlApproxTokens` → `outputApproxTokens` and `% saved`.
- **60-second in-memory cache:** calling `vakskit_page_outline` followed by `vakskit_fetch_markdown(section="...")` or `vakskit_seo_audit` reuses the cached page with zero extra network requests.

---

## Available Tools

| Tool | What it returns | Key parameters | Typical size |
| --- | --- | --- | --- |
| `vakskit_page_outline` | Title, description, 0–100 SEO score, issue counts, H1–H6 sections with per-section token estimates, page stats | `url`, `mainOnly?` | ~150–300 tokens |
| `vakskit_fetch_markdown` | Clean GitHub-flavored Markdown + YAML frontmatter + token telemetry footer | `url`, `section?`, `mainOnly?`, `maxChars?`, `stripImages?`, `stripLinks?`, `includeFrontmatter?` | 80–95% smaller than HTML |
| `vakskit_seo_audit` | 0–100 SEO score + checks (title/description length, canonical mismatch, H1 count, heading level skips, viewport, Open Graph, Twitter cards, missing alt text, JSON-LD validity) | `url`, `format?: "compact" \| "json" \| "markdown" \| "html_tags" \| "typescript"` | ~350–600 tokens (`compact`) |
| `vakskit_site_files` | Checks & reads `/llms.txt`, `/llms-full.txt`, `/robots.txt`, `/sitemap.xml` | `url`, `files?`, `maxCharsPerFile?` | Minimal |
| `vakskit_extract_structured` | Extracts *only* the exact slices requested | `url`, `pick: ("meta" \| "openGraph" \| "twitter" \| "jsonLd" \| "headings" \| "links" \| "images" \| "hreflang" \| "icons")[]`, `limit?` | Minimal |

---

## Installation & Setup

### Option 1: Using `npx` (once `vakskit-mcp` is published on npm)

Zero cloning required — requires Node.js 20.19+ (or 22.12+):

#### Claude Code
```bash
claude mcp add vakskit -- npx -y vakskit-mcp
```

#### Claude Desktop
Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "npx",
      "args": ["-y", "vakskit-mcp"]
    }
  }
}
```

#### Gemini CLI
Add to `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "npx",
      "args": ["-y", "vakskit-mcp"]
    }
  }
}
```

#### Cursor
Add to `.cursor/mcp.json` (workspace) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "npx",
      "args": ["-y", "vakskit-mcp"]
    }
  }
}
```

#### Antigravity (Full Plugin: MCP + Skills + Rules)
Copy the `plugin/` folder from this repo into `~/.gemini/config/plugins/vakskit/`:

```bash
git clone https://github.com/joe-watson-dev/vakskit.git
cp -R vakskit/plugin ~/.gemini/config/plugins/vakskit
```

---

### Option 2: Run Directly From This Repo (No npm Publish Required)

Works immediately for local development or private forks:

```bash
git clone https://github.com/joe-watson-dev/vakskit.git
cd vakskit
pnpm mcp:install
pnpm mcp:build
```

- **Antigravity:** run `pnpm plugin:install` (copies `plugin/` into `~/.gemini/config/plugins/vakskit/` and wires `mcp_config.json` directly to your local `mcp/dist/index.js`).
- **Claude Code:**
  ```bash
  claude mcp add vakskit -- node /ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js
  ```
- **Claude Desktop / Gemini CLI / Cursor:** use `"command": "node"` and `"args": ["/ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js"]`.

---

## Recommended Token-Saving Workflow

For the best token efficiency in any agent:

1. **Docs / multi-page sites:** call `vakskit_site_files` with `files: ["llms.txt"]` first to discover clean index links.
2. **Long pages:** call `vakskit_page_outline` (~150–300 tokens), pick the exact heading index you need, then call `vakskit_fetch_markdown` with `section: "3"` and `stripImages: true`.
3. **SEO reviews:** call `vakskit_seo_audit` with `format: "compact"` + `vakskit_site_files` in parallel.
4. **Targeted metadata/links:** call `vakskit_extract_structured` with the smallest `pick` array you need.

---

## Privacy & Security

- **100% local:** the MCP server runs locally on your machine over `stdio` and never sends data to VAKAKS or any third-party proxy.
- **Protocol guard:** only `http://` and `https://` URLs are accepted.
- **SSRF protection:** loopback and private network addresses (`localhost`, `127.0.0.1`, `10.x`, `192.168.x`, `169.254.x`, `.local`, `.internal`) are blocked by default. To audit a local dev server (e.g. `http://localhost:3000`), set `VAKSKIT_ALLOW_PRIVATE_URLS=1` in your MCP `env` block.
- **Size & timeout limits:** HTTP fetches time out after 15 seconds and cap response bodies at 5 MB.

---

## Publishing `vakskit-mcp` to npm (Maintainers)

```bash
pnpm --dir mcp install
pnpm --dir mcp build
pnpm --dir mcp publish --access public
```

`prepublishOnly` automatically type-checks and rebuilds `mcp/dist/index.js` before publishing.
