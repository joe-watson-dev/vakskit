import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import type { PageResult } from './types';
import { cleanUrl } from './url';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '_',
});
turndown.use(gfm);
turndown.remove(['script', 'style']);

const yaml = (s: string) => JSON.stringify(s); // JSON strings are valid YAML scalars

/**
 * Image CDNs and frameworks that proxy the real image through a URL parameter
 * (Next.js /_next/image, Vercel /_vercel/image, Nuxt /_ipx… ). Unwrap them so
 * the Markdown points at the actual image.
 */
export function unwrapImageProxies(md: string, pageUrl: string) {
  return md.replace(/\bhttps?:\/\/[^\s)"']*\/_(?:next|vercel)\/image\/?\?[^\s)"']*/g, (proxied) => {
    try {
      const inner = new URL(proxied).searchParams.get('url');
      return inner ? new URL(inner, pageUrl).href : proxied;
    } catch {
      return proxied;
    }
  });
}

/**
 * Carousels and marquees repeat their items so the loop scrolls smoothly.
 * Remove a run of 3+ blocks that immediately repeats itself.
 */
export function dropRepeatedRuns(md: string) {
  const blocks = md.split(/\n{2,}/);
  if (blocks.length > 3000) return md;
  for (let i = 0; i < blocks.length; i++) {
    const maxK = Math.min(200, Math.floor((blocks.length - i) / 2));
    for (let k = maxK; k >= 3; k--) {
      let same = true;
      for (let j = 0; j < k && same; j++) same = blocks[i + j] === blocks[i + k + j];
      if (same) {
        blocks.splice(i + k, k);
        k = Math.min(200, Math.floor((blocks.length - i) / 2)) + 1; // check again for a third copy
      }
    }
  }
  return blocks.join('\n\n');
}

/**
 * Embedded players (iframe, video, audio, embed) come through as raw HTML.
 * Turn each into a plain Markdown link so the output stays Markdown.
 */
export function embedsToLinks(md: string, pageUrl: string) {
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];
  return md
    .replace(/<(iframe|video|audio|embed)\b[^>]*>(?:[\s\S]*?<\/\1>)?/gi, (tag, kind: string) => {
      const src = attr(tag, 'src') || tag.match(/<source[^>]*src\s*=\s*["']([^"']+)["']/i)?.[1];
      if (!src) return '';
      let href = src;
      try {
        href = new URL(src, pageUrl).href;
      } catch {
        /* keep as is */
      }
      const label = attr(tag, 'title') || attr(tag, 'aria-label') || (kind.toLowerCase() === 'audio' ? 'Audio' : 'Embedded video');
      return `[▶ ${label}](${href})`;
    })
    .replace(/<\/?(?:source|track|param)\b[^>]*>/gi, '');
}

/** Only keep a "published" value that is a real date (not "3:19 PM"). */
function realDate(value?: string) {
  if (!value || !/\d{4}/.test(value)) return undefined;
  const t = Date.parse(value);
  return Number.isNaN(t) ? undefined : value;
}

/** Tidy converter output: list spacing, blank lines, headings split by <br>. */
export function tidy(md: string) {
  return (
    md
      .replace(/^(\s*)([-*+]|\d+\.)\s{2,}/gm, '$1$2 ') // "-   item" -> "- item"
      // "## Don't let your dream\ntrip slip away." (a <br> inside a heading) -> one line
      .replace(/^(#{1,6} [^\n]*?)(?: {2}|\\)?\n(?=[^\n#>\-*\d|`![\s])([^\n]+)/gm, (m, head: string, rest: string) =>
        rest.length < 80 && !/[.!?:]$/.test(head.trim()) ? `${head.trimEnd()} ${rest.trim()}` : m
      )
      // "now.Pay over time" in headings: a <br> or block span lost its space
      .replace(/^#{1,6} .*$/gm, (h) => h.replace(/([a-z0-9][.!?])([A-Z])/g, '$1 $2'))
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

const yamlLine = (key: string, value: string | number | undefined | null) =>
  value === undefined || value === null || value === '' ? null : `${key}: ${typeof value === 'number' ? value : yaml(String(value))}`;

export type BuildMarkdownOptions = {
  includeFrontmatter?: boolean;
  stripImages?: boolean;
  stripLinks?: boolean;
};

/** Optional extra token reduction: strip Markdown images and/or unwrap links to plain text. */
export function compactMarkdown(md: string, opts: { stripImages?: boolean; stripLinks?: boolean }): string {
  let out = md;
  if (opts.stripImages) {
    // Remove image-only links [![alt](img)](href) and standalone ![alt](img)
    out = out.replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, '');
    out = out.replace(/!\[[^\]]*\]\([^)]+\)/g, '');
  }
  if (opts.stripLinks) {
    // Replace [label](url) with label (leave images untouched if stripImages was false)
    out = out.replace(/(?<!!)\[([^\]]+)\]\([^)]+\)/g, '$1');
  }
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Build the Markdown document. Uses Defuddle's Markdown when the page gave it
 * (main content found, headings, code blocks, footnotes standardized), and
 * falls back to Turndown on the HTML snapshot otherwise. Page info goes in
 * YAML front-matter (static-site generators, CMSs and LLM pipelines read it).
 */
export function buildMarkdown(page: PageResult, options: BuildMarkdownOptions = {}) {
  const { includeFrontmatter = true, stripImages = false, stripLinks = false } = options;
  const { seo } = page;
  const raw = page.markdown?.trim() ? page.markdown : turndown.turndown(page.html);
  let body = tidy(dropRepeatedRuns(embedsToLinks(unwrapImageProxies(raw, seo.url), seo.url)));
  if (stripImages || stripLinks) {
    body = compactMarkdown(body, { stripImages, stripLinks });
  }
  const front = [
    '---',
    yamlLine('title', seo.title || seo.url),
    yamlLine('description', seo.description),
    yamlLine('author', page.meta?.author),
    yamlLine('published', realDate(page.meta?.published)),
    yamlLine('site', page.meta?.site),
    yamlLine('image', page.meta?.image && unwrapImageProxies(page.meta.image, seo.url)),
    yamlLine('source', cleanUrl(seo.url)),
    yamlLine('lang', seo.lang),
    '---',
    '',
  ].filter((l): l is string => l !== null);
  // Defuddle turns the H1 into an H2, or drops it when it looks like the title.
  // Give the document one H1: the page's own main heading, else its title.
  const h1 = page.meta?.h1;
  let doc = body;
  const demoted = h1 ? doc.indexOf(`## ${h1}\n`) : -1;
  if (!/^# /m.test(doc) && demoted !== -1) doc = doc.slice(0, demoted) + doc.slice(demoted + 1); // "## Title" -> "# Title"
  const heading = /^# /m.test(doc) ? '' : `# ${h1 || seo.title || seo.url}\n\n`;
  return (includeFrontmatter ? front.join('\n') + '\n' : '') + heading + doc + '\n';
}

export type MarkdownSection = {
  index: number;
  level: number;
  title: string;
  chars: number;
  approxTokens: number;
  content: string;
};

/** Fast model-agnostic token estimate (~4 chars/token for English/Markdown/HTML). */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export type TokenTelemetry = {
  rawHtmlChars: number;
  rawHtmlApproxTokens: number;
  outputChars: number;
  outputApproxTokens: number;
  tokensSaved: number;
  savedPercent: number;
};

export function tokenTelemetry(rawHtml: string, output: string): TokenTelemetry {
  const rawHtmlChars = rawHtml.length;
  const outputChars = output.length;
  const rawHtmlApproxTokens = estimateTokens(rawHtml);
  const outputApproxTokens = estimateTokens(output);
  const tokensSaved = Math.max(0, rawHtmlApproxTokens - outputApproxTokens);
  const savedPercent = rawHtmlApproxTokens > 0 ? Math.max(0, Math.round((tokensSaved / rawHtmlApproxTokens) * 1000) / 10) : 0;
  return {
    rawHtmlChars,
    rawHtmlApproxTokens,
    outputChars,
    outputApproxTokens,
    tokensSaved,
    savedPercent,
  };
}

/** Split a Markdown document into heading-delimited sections (ignoring YAML frontmatter and fenced code blocks). */
export function parseMarkdownSections(md: string): MarkdownSection[] {
  const body = md.replace(/^---\n[\s\S]*?\n---\n+/, '');
  const lines = body.split('\n');
  const headers: { lineIndex: number; level: number; title: string }[] = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (m) {
      headers.push({ lineIndex: i, level: m[1].length, title: m[2].trim() });
    }
  }
  return headers.map((h, idx) => {
    let endLine = lines.length;
    for (let j = idx + 1; j < headers.length; j++) {
      if (headers[j].level <= h.level) {
        endLine = headers[j].lineIndex;
        break;
      }
    }
    const content = lines.slice(h.lineIndex, endLine).join('\n').trim();
    return {
      index: idx + 1,
      level: h.level,
      title: h.title,
      chars: content.length,
      approxTokens: estimateTokens(content),
      content,
    };
  });
}

/** Find a section by 1-based index string ("3") or case-insensitive heading match. */
export function extractMarkdownSection(md: string, query: string): MarkdownSection | null {
  const sections = parseMarkdownSections(md);
  if (!sections.length) return null;
  const trimmed = query.trim();
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return sections.find((s) => s.index === num) ?? null;
  }
  const needle = trimmed.toLowerCase();
  return (
    sections.find((s) => s.title.toLowerCase() === needle) ??
    sections.find((s) => s.title.toLowerCase().includes(needle)) ??
    null
  );
}
