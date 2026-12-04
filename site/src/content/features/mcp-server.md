---
title: Free Local MCP Server
tagline: Connect Claude, Gemini, Cursor, and Antigravity to any web page with 80–95% fewer tokens.
summary: Free local stdio MCP server (vakskit-mcp) using Defuddle to return page outlines, section Markdown, SEO audits, and crawler files with 80–95% fewer tokens.
order: 1
product: mcp
badge: npx vakskit-mcp
accent: violet
since: v0.1.1
highlights:
  - 80–95% fewer LLM context tokens vs raw HTML fetches
  - Outline-first reading (~150–300 tokens) with per-section token estimates
  - 60-second in-memory cache so follow-up calls make zero extra network requests
  - Built-in SSRF protection, 15s timeout, and 5 MB response cap
mcpTools:
  - vakskit_page_outline
  - vakskit_fetch_markdown
  - vakskit_seo_audit
  - vakskit_site_files
  - vakskit_extract_structured
---

## Why VaksKit MCP exists

Fetching raw web pages with `curl`, `fetch`, or generic scrapers dumps **30,000–120,000+ tokens** of inline SVGs, `<script>` bundles, CSS utility classes, navbars, cookie banners, and duplicated carousels straight into your AI agent's context window.

`vakskit-mcp` runs **locally on your machine** over `stdio`, powered by the exact same Defuddle + SEO engine as the VaksKit Chrome extension. Every page is stripped, structured, and scored before a single token reaches your LLM.

## The 5 MCP tools

| Tool | What it returns | Typical size |
| --- | --- | --- |
| `vakskit_page_outline` | Title, description, 0–100 SEO score, issue counts, H1–H6 sections with per-section token estimates | ~150–300 tokens |
| `vakskit_fetch_markdown` | Clean GitHub-flavored Markdown + YAML frontmatter + live token-savings telemetry | 80–95% smaller than HTML |
| `vakskit_seo_audit` | 0–100 score + checks (canonical mismatch, heading skips, missing alt text, JSON-LD validity) or exports (`json`, `typescript`, `html_tags`, `markdown`) | ~350–600 tokens (`compact`) |
| `vakskit_site_files` | Checks & reads `/llms.txt`, `/llms-full.txt`, `/robots.txt`, and `/sitemap.xml` | Minimal |
| `vakskit_extract_structured` | Extracts *only* the requested slices (`meta`, `openGraph`, `twitter`, `jsonLd`, `headings`, `links`, `images`, `hreflang`, `icons`) | Minimal |

## Recommended token-saving workflow

1. **Documentation sites:** Call `vakskit_site_files` with `files: ["llms.txt"]` first to discover clean index links.
2. **Long articles or references:** Call `vakskit_page_outline` (~150–300 tokens), pick the heading index you care about, then call `vakskit_fetch_markdown` with `section: "3"` and `stripImages: true`.
3. **SEO reviews:** Run `vakskit_seo_audit` (`format: "compact"`) and `vakskit_site_files` in parallel.
4. **Targeted scraping:** Call `vakskit_extract_structured` with the smallest `pick` array you need.

## Local-first security & privacy

- **No proxy, no cloud, no API key:** All HTTP requests go directly from your machine.
- **Protocol guard:** Only `http://` and `https://` URLs are allowed.
- **SSRF protection:** Loopback and private network ranges (`localhost`, `127.0.0.1`, `10.x`, `192.168.x`, `.local`) are blocked by default. To audit a local dev server, set `VAKSKIT_ALLOW_PRIVATE_URLS=1` in your MCP `env` block.
