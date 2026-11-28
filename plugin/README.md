# VaksKit Plugin & Free Local MCP Server

Token-efficient web data extraction, section-level Markdown reading, and on-page SEO + AI-readiness auditing for **Antigravity, Claude Desktop, Claude Code, Gemini CLI, and Cursor** — 100% free, local, and with zero API keys.

Powered by the same core engine as the [VaksKit Chrome Extension](../README.md) (`Defuddle` + `linkedom` + `turndown` + VaksKit SEO scorer & cleaner).

## Why VaksKit Saves 80–95% of Tokens

Raw web pages often contain 30,000–120,000+ tokens of scripts, SVGs, CSS classes, navbars, footers, and duplicated carousels. VaksKit strips all of that locally before anything enters your LLM context:

| Tool | Purpose | Typical Cost |
| --- | --- | --- |
| `vakskit_page_outline` | Title, description, SEO score, H1–H6 sections with per-section token estimates | ~150–300 tokens |
| `vakskit_fetch_markdown` | Clean Markdown with YAML frontmatter, `section` filter, `stripImages`, `stripLinks`, `maxChars` | 80–95% smaller than HTML |
| `vakskit_seo_audit` | 0–100 score, upgraded checks (invalid JSON-LD, heading skips, canonical mismatch), export formats | ~350–600 tokens (`compact`) |
| `vakskit_site_files` | Reads `/llms.txt`, `/llms-full.txt`, `/robots.txt`, `/sitemap.xml` (ignores SPA HTML fallbacks) | Minimal |
| `vakskit_extract_structured` | Returns *only* requested slices (`meta`, `openGraph`, `twitter`, `jsonLd`, `headings`, `links`, `images`, `hreflang`, `icons`) | Minimal |

Every tool reports live **token-savings telemetry** (`rawHtmlApproxTokens` → `outputApproxTokens`, `% saved`).

---

## Quick Setup (From This Repo)

```bash
pnpm mcp:install
pnpm mcp:build
```

### 1. Antigravity (Plugin Bundle: MCP + Skills + Rules)

Install the full plugin into `~/.gemini/config/plugins/vakskit`:

```bash
pnpm plugin:install
```

This installs:
- `plugin.json` + VaksKit icon
- `mcp_config.json` wired directly to your local `mcp/dist/index.js`
- Skills: `vakskit-web-research` and `vakskit-seo-audit`
- Always-on token-saving rule: `rules/AGENTS.md`

---

### 2. Claude Code

```bash
claude mcp add vakskit -- node /ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js
```

*(Once published to npm as `vakskit-mcp`: `claude mcp add vakskit -- npx -y vakskit-mcp`)*

---

### 3. Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js"]
    }
  }
}
```

---

### 4. Gemini CLI

Add to `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js"]
    }
  }
}
```

---

### 5. Cursor

Add to `.cursor/mcp.json` (workspace) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/vakskit/mcp/dist/index.js"]
    }
  }
}
```

---

## Security & Local Dev Testing

- Only `http://` and `https://` URLs are accepted.
- Private/loopback hosts (`localhost`, `127.0.0.1`, `10.x`, `192.168.x`, etc.) are blocked by default to prevent SSRF.
- To test against a local dev server (e.g. `http://localhost:3000`), set `env: { "VAKSKIT_ALLOW_PRIVATE_URLS": "1" }` in your MCP server config.
