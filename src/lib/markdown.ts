import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { currentTheme } from './theme';

export { buildMarkdown, compactMarkdown, dropRepeatedRuns, embedsToLinks, estimateTokens, extractMarkdownSection, parseMarkdownSections, tidy, tokenTelemetry, unwrapImageProxies } from './markdown-core';
export type { BuildMarkdownOptions, MarkdownSection, TokenTelemetry } from './markdown-core';

/** Markdown -> HTML (GitHub flavored), sanitized. Front-matter is skipped. */
export function markdownToHtml(md: string) {
  const content = md.replace(/^---\n[\s\S]*?\n---\n/, '');
  const raw = marked.parse(content, { gfm: true, async: false }) as string;
  return DOMPurify.sanitize(raw, { USE_PROFILES: { html: true } });
}

/**
 * Wrap a fragment in a full standalone HTML document.
 * theme 'auto' (downloads) follows the reader's system setting;
 * 'light' / 'dark' (in-app previews) match VaksKit's current theme.
 */
export function htmlDocument(body: string, title = 'Document', theme: 'auto' | 'light' | 'dark' = 'auto') {
  const dark = `--fg:#e6edf3;--bg:#0d1117;--muted:#9198a1;--line:#3d444d;--code:#151b23;--link:#4493f8;color-scheme:dark;`;
  return `<!doctype html>
<html lang="en"${theme === 'auto' ? '' : ` class="${theme}"`}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title.replace(/</g, '&lt;')}</title>
<style>
  :root { --fg:#1f2328; --bg:#ffffff; --muted:#59636e; --line:#d0d7de; --code:#f6f8fa; --link:#0969da; color-scheme: light; }
  @media (prefers-color-scheme: dark) { :root:not(.light) { ${dark} } }
  :root.dark { ${dark} }
  body { max-width: 760px; margin: 1.5rem auto; padding: 0 1rem; font: clamp(14px, 13px + 0.4vw, 17px)/1.65 system-ui, sans-serif; color: var(--fg); background: var(--bg); }
  h1 { font-size: 1.7em; line-height: 1.25; } h2 { font-size: 1.35em; } h3 { font-size: 1.15em; }
  a { color: var(--link); }
  img { max-width: 100%; height: auto; }
  pre { background: var(--code); padding: 1rem; border-radius: 8px; overflow: auto; }
  code { font-family: ui-monospace, Menlo, monospace; font-size: .9em; }
  :not(pre) > code { background: var(--code); padding: .1em .35em; border-radius: 4px; }
  table { border-collapse: collapse; display: block; overflow-x: auto; } th, td { border: 1px solid var(--line); padding: .4rem .7rem; }
  blockquote { margin: 0; padding-left: 1rem; border-left: 4px solid var(--line); color: var(--muted); }
  hr { border: 0; border-top: 1px solid var(--line); }
</style>
</head>
<body>
${body}
</body>
</html>
`;
}

/** Preview version: matches VaksKit's theme, and links open in a new tab. */
export const previewDocument = (html: string, title = 'Preview') =>
  htmlDocument(html, title, currentTheme()).replace('<head>', '<head><base target="_blank" />');
