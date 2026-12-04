---
title: SEO Report & Code Exports
tagline: Audit any page on a 0–100 scale and export ready-to-paste JSON, TypeScript, HTML, or Markdown.
summary: Inspect titles, descriptions, canonicals, heading hierarchy, Open Graph, Twitter cards, alt text, and JSON-LD validity, then export directly into your codebase.
order: 2
product: both
badge: .json · .ts · .html
accent: amber
since: v0.1.0
highlights:
  - 0–100 weighted SEO score with a Google-style SERP preview
  - Detects canonical mismatches, heading-level skips (e.g. H1 → H3), missing alt text, and invalid JSON-LD
  - Framework-agnostic exports in JSON, TypeScript, HTML <head> tags, and Markdown report
  - Available both in Chrome's side panel and via vakskit_seo_audit in MCP
mcpTools:
  - vakskit_seo_audit
  - vakskit_extract_structured
---

## Actionable SEO diagnostics, not bloat

VaksKit gives you an instant **0–100 SEO score** paired with a Google-style search snippet preview and a clear checklist of what passes, what needs attention, and what is broken:

- **Title & description length** checks with exact character counts
- **Canonical URL validation**, including mismatch detection against the active URL
- **Heading structure** inspection (H1 count and heading-level skips such as jumping from `<h1>` directly to `<h3>`)
- **Open Graph & Twitter Card** completeness
- **Image alt-text coverage** and link stats (internal vs external)
- **JSON-LD structured data** parsing and syntax validation

## Export directly into any project

Instead of manually transcribing metadata from DevTools, export the inspected page in the format your workflow needs:

- **JSON (`.json`)**: structured metadata payload for scripts, migrations, or CMS imports
- **TypeScript (`.ts`)**: typed metadata object ready to drop into Next.js, Astro, or Vite apps
- **HTML `<head>` tags (`.html`)**: clean, copy-ready `<meta>` and `<link>` tags
- **Markdown report (`.md`)**: shareable audit summary for PR descriptions, issues, or client handoffs

## Same engine in your AI agent

With `vakskit-mcp`, your coding agent can run the exact same audit on any URL using `vakskit_seo_audit(url, format="compact")` in ~350–600 tokens, or request `format="typescript"` / `format="html_tags"` to generate fixes immediately.
