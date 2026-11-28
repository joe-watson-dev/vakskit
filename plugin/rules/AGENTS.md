# VaksKit Token-Saving Web & SEO Rules

When the user asks to read a public web page, extract structured web data, or audit a page's on-page SEO:

- Prefer `vakskit` MCP tools over raw HTTP/HTML fetches to avoid wasting context tokens on boilerplate markup, scripts, and navigation chrome.
- For unfamiliar or long pages, call `vakskit_page_outline` first (~150–300 tokens), then call `vakskit_fetch_markdown` with a specific `section` (and `stripImages: true` when images are unnecessary).
- For documentation sites, check `vakskit_site_files` (`llms.txt`) first before reading multiple pages.
- For on-page SEO checks, start with `vakskit_seo_audit` using `format: "compact"`.
- For specific fields only (links, JSON-LD, Open Graph, headings, images), use `vakskit_extract_structured` with the minimal `pick` array.
