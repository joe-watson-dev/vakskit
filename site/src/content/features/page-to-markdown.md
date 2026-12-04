---
title: Clean Page → Markdown
tagline: Turn noisy web pages into clean GitHub-flavored Markdown with YAML frontmatter.
summary: Powered by Defuddle and Turndown GFM, VaksKit extracts only the main content, strips boilerplate chrome and image-proxy bloat, and reports live token savings.
order: 3
product: both
badge: .md
accent: teal
since: v0.1.0
highlights:
  - Defuddle main-content isolation + Turndown GitHub-flavored Markdown
  - Automatic YAML frontmatter (title, URL, description, author, published date)
  - Section-level reading and stripImages / stripLinks options in MCP
  - Live raw-HTML vs Markdown token-savings telemetry
mcpTools:
  - vakskit_page_outline
  - vakskit_fetch_markdown
---

## Built for both reading and LLM context

Most "save as Markdown" tools dump navigation bars, cookie banners, duplicated carousels, and verbose Next.js / Vercel image-proxy query strings into the output.

VaksKit runs **Defuddle** plus a custom cleaning pass before converting HTML to GitHub-flavored Markdown with **Turndown**:

- **Clean main content** by default (with a one-click toggle to include the full page when needed)
- **YAML frontmatter** with canonical URL, title, description, and metadata
- **Raw & rendered preview** right inside Chrome's side panel, with one-click Copy or `.md` download

## Outline-first reading for AI agents

In `vakskit-mcp`, every `vakskit_fetch_markdown` call includes live token telemetry (`rawHtmlApproxTokens` → `outputApproxTokens` and `% saved`). Combined with `vakskit_page_outline`, an agent can inspect every heading's token cost first and fetch **only the exact section** it needs.
