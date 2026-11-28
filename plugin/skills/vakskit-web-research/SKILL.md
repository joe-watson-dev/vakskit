---
name: vakskit-web-research
description: Read, summarize, and extract structured data from any public web page with 80-95% fewer tokens using the free local VaksKit MCP server. Use when fetching documentation, articles, landing pages, metadata, links, or site crawler files (llms.txt, robots.txt, sitemap.xml).
---

# VaksKit Token-Efficient Web Research

Use the `vakskit` MCP tools to inspect websites without dumping raw HTML or noisy navigation chrome into the context window.

## Token-Saving Workflow

1. **For docs or multi-page sites, check site files first.**
   Call `vakskit_site_files` on the site URL (optionally `files: ["llms.txt", "sitemap.xml"]`). If `/llms.txt` exists, use it to locate the exact page URL you need before fetching HTML pages.

2. **Outline before reading full content.**
   Call `vakskit_page_outline` on the target URL first (~150–300 tokens). Review:
   - `title`, `description`, and `fullMarkdownApproxTokens`
   - `sections[]` with each section's `index`, `level`, `title`, and `approxTokens`

3. **Pull only what you need.**
   - **Specific topic on a long page:** Call `vakskit_fetch_markdown` with `section` set to the section index (e.g. `"3"`) or heading substring.
   - **Prose-only reading (maximum token savings):** Pass `stripImages: true` and `stripLinks: true` when image URLs or hyperlinks are unnecessary.
   - **Structured data only:** Call `vakskit_extract_structured` with only the slices needed (`meta`, `openGraph`, `twitter`, `jsonLd`, `headings`, `links`, `images`, `hreflang`, `icons`) and a tight `limit`.
   - **Full article/page:** Call `vakskit_fetch_markdown` with `mainOnly: true` (default) and set `maxChars` if the outline shows a very large page.

4. **Surface token savings concisely when relevant.**
   Each response includes token-savings telemetry (`rawHtmlApproxTokens` → `outputApproxTokens`, `savedPercent`).

## Guardrails

- VaksKit fetches public `http://` and `https://` pages using a lightweight DOM parser (`linkedom` + `Defuddle`). For pages that require login or heavy client-side JavaScript rendering, note that the static HTML returned minimal content and fall back to browser tools if needed.
- Never fetch the same page multiple times unnecessarily — the server caches parsed pages for 60 seconds, so calling `vakskit_page_outline` followed by `vakskit_fetch_markdown(section=...)` incurs no extra network request.
