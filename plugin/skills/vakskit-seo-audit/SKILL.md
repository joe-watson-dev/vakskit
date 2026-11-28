---
name: vakskit-seo-audit
description: Run a fast, free, token-efficient on-page SEO and AI-readiness audit on any public web page using the VaksKit MCP server. Checks score, meta tags, canonicals, headings hierarchy, Open Graph, Twitter cards, alt text, JSON-LD validity, and llms.txt/robots.txt/sitemap.xml, and produces actionable fixes and exportable snippets.
---

# VaksKit On-Page SEO & AI-Readiness Audit

Perform a thorough, low-token SEO audit of any public web page using VaksKit's local MCP tools.

## Audit Procedure

1. **Gather signals in parallel.**
   - Call `vakskit_seo_audit` with `format: "compact"` (returns the 0–100 score, prioritized issues, core metadata, social tag keys, JSON-LD `@type` summary, heading outline, stats, and missing-alt samples in ~350–600 tokens).
   - Call `vakskit_site_files` on the same URL to check `/llms.txt`, `/llms-full.txt`, `/robots.txt`, and `/sitemap.xml`.

2. **Inspect details only when flagged.**
   - If JSON-LD is invalid or needs inspection, call `vakskit_extract_structured` with `pick: ["jsonLd"]`.
   - If social previews need fixing, call `vakskit_extract_structured` with `pick: ["openGraph", "twitter"]`.
   - If content quality or keyword alignment needs review, call `vakskit_page_outline` or `vakskit_fetch_markdown` with `stripImages: true`.

3. **Deliver an actionable report.**
   Organize findings clearly:
   - **Score & Snapshot:** `score/100`, URL, title/description character counts, word count, and AI-readiness status (`llms.txt`, `robots.txt`, `sitemap.xml`).
   - **Errors (Fix First):** Missing `<title>`, missing meta description, missing `<h1>`, invalid JSON-LD blocks.
   - **Warnings (High Value):** Title/description length out of range, missing canonical, multiple `<h1>`s, skipped heading levels (`H1→H3`), missing `lang` or `viewport`, missing Open Graph / `og:image`, images missing `alt`, `noindex` directives.
   - **Info / Enhancements:** Canonical mismatch vs. page URL, missing Twitter cards, missing JSON-LD structured data, missing `/llms.txt`.
   - **Copy-Ready Fixes:** Provide concrete rewritten `<title>`, `<meta name="description">`, canonical/OG tags, or valid JSON-LD snippets grounded strictly in the extracted page content.

4. **Code Exports on Request.**
   If the user wants project-ready exports, call `vakskit_seo_audit` with `format: "json"`, `"typescript"`, `"html_tags"`, or `"markdown"`.
