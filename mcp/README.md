# vakskit-mcp

A **100% free, local MCP server** for token-efficient web data extraction, section-level Markdown reading, and on-page SEO + AI-readiness auditing. Built for **Claude Code, Claude Desktop, Gemini CLI, Antigravity, and Cursor** — no API keys, no paid backend, no headless browser required.

Part of [VaksKit](https://github.com/joe-watson-dev/vakskit) by **VAKAKS Dev Team**.

## Why It Saves 80–95% of Context Tokens

Raw web HTML typically injects 30k–120k+ tokens of scripts, SVGs, CSS classes, navbars, and footers into your agent. `vakskit-mcp` strips noise locally with Defuddle + VaksKit cleaners and exposes targeted tools:

| Tool | Purpose | Typical Cost |
| --- | --- | --- |
| `vakskit_page_outline` | Title, description, SEO score, H1–H6 sections with per-section token estimates | ~150–300 tokens |
| `vakskit_fetch_markdown` | Clean Markdown + YAML frontmatter, `section` filter, `stripImages`, `stripLinks`, `maxChars` | 80–95% smaller than HTML |
| `vakskit_seo_audit` | 0–100 score, checks (meta, canonical mismatch, heading skips, alt text, JSON-LD validity), exports | ~350–600 tokens (`compact`) |
| `vakskit_site_files` | Reads `/llms.txt`, `/llms-full.txt`, `/robots.txt`, `/sitemap.xml` (ignores SPA HTML fallbacks) | Minimal |
| `vakskit_extract_structured` | Returns *only* requested slices (`meta`, `openGraph`, `twitter`, `jsonLd`, `headings`, `links`, `images`, `hreflang`, `icons`) | Minimal |

Every response includes live token-savings telemetry (`rawHtmlApproxTokens` → `outputApproxTokens`, `% saved`).

## Quick Start

Requires Node.js 20.19+.

### Claude Code
```bash
claude mcp add vakskit -- npx -y vakskit-mcp
```

### Claude Desktop / Gemini CLI / Cursor
Add to your MCP config file (`claude_desktop_config.json`, `~/.gemini/settings.json`, or `.cursor/mcp.json`):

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

### Local Dev Server Audits
Private/loopback hosts (`localhost`, `127.0.0.1`, etc.) are blocked by default for SSRF safety. To test against a local dev server, set:

```json
{
  "mcpServers": {
    "vakskit": {
      "command": "npx",
      "args": ["-y", "vakskit-mcp"],
      "env": {
        "VAKSKIT_ALLOW_PRIVATE_URLS": "1"
      }
    }
  }
}
```

## License

MIT © VAKAKS Dev Team
