import { Defuddle } from 'defuddle/node';
import { parseHTML } from 'linkedom';
import type { ArticleMeta, MetaGroup, PageResult, Seo } from '../../src/lib/types';

export type ExtractedLink = {
  href: string;
  text: string;
  external: boolean;
  nofollow: boolean;
};

export type ExtractedImage = {
  src: string;
  alt: string | null;
};

export type FetchedPage = {
  url: string;
  status: number;
  contentType: string;
  rawHtml: string;
  page: PageResult;
  links: ExtractedLink[];
  images: ExtractedImage[];
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB safety guard
const FETCH_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 60_000;
const MAX_CACHE_ENTRIES = 20;

const cache = new Map<string, { expiresAt: number; data: FetchedPage }>();

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (/^(fc|fd|fe80):/i.test(h)) return true;
  return false;
}

export function assertAllowedUrl(rawUrl: string): URL {
  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL: "${rawUrl}". Include the full http:// or https:// scheme.`);
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error(`Unsupported protocol "${u.protocol}". Only http:// and https:// URLs are allowed.`);
  }
  const allowPrivate = process.env.VAKSKIT_ALLOW_PRIVATE_URLS === '1';
  if (!allowPrivate && isPrivateHost(u.hostname)) {
    throw new Error(`Refusing to fetch private/local host "${u.hostname}". Set VAKSKIT_ALLOW_PRIVATE_URLS=1 to allow local dev targets.`);
  }
  return u;
}

async function readResponseWithLimit(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          chunks.push(value.subarray(0, value.byteLength - (total - maxBytes)));
          break;
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(Math.min(total, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(merged);
}

function escapeAttrValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function extractDomData(rawHtml: string, finalUrl: string, mainOnly: boolean): { seo: Seo; html: string; links: ExtractedLink[]; images: ExtractedImage[]; h1?: string } {
  const { document: doc } = parseHTML(rawHtml);
  const pageOriginHost = new URL(finalUrl).hostname;

  const abs = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
      return new URL(url, finalUrl).href;
    } catch {
      return url;
    }
  };

  const text = (el: Element | null | undefined) => (el?.textContent || '').replace(/\s+/g, ' ').trim();

  const metaBy = (attr: 'name' | 'property', key: string): string | null => {
    const lower = key.toLowerCase();
    const metas = doc.querySelectorAll(`meta[${attr}]`);
    for (const m of metas) {
      if ((m.getAttribute(attr) || '').trim().toLowerCase() === lower) {
        const content = m.getAttribute('content')?.trim();
        if (content) return content;
      }
    }
    return null;
  };

  const linkRel = (rel: string): string | null => {
    const lower = rel.toLowerCase();
    for (const l of doc.querySelectorAll('link[rel]')) {
      const tokens = (l.getAttribute('rel') || '').toLowerCase().split(/\s+/);
      if (tokens.includes(lower)) {
        const href = l.getAttribute('href')?.trim();
        if (href) return href;
      }
    }
    return null;
  };

  const groupMeta = (prefix: string): MetaGroup => {
    const out: MetaGroup = {};
    for (const m of doc.querySelectorAll('meta[property], meta[name]')) {
      const key = (m.getAttribute('property') || m.getAttribute('name') || '').trim();
      if (!key.toLowerCase().startsWith(prefix)) continue;
      const content = m.getAttribute('content')?.trim();
      if (!content) continue;
      const prev = out[key];
      out[key] = prev === undefined ? content : ([] as string[]).concat(prev, content);
    }
    return out;
  };

  const jsonLd: unknown[] = [];
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      jsonLd.push(JSON.parse(s.textContent || ''));
    } catch {
      jsonLd.push({ _invalid: true, raw: (s.textContent || '').trim().slice(0, 2000) });
    }
  }

  const headings = Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    .map((h) => ({ level: Number(h.tagName[1]), text: text(h) }))
    .filter((h) => h.text);

  let internal = 0;
  let external = 0;
  let nofollow = 0;
  const links: ExtractedLink[] = [];
  const seenLinkKeys = new Set<string>();

  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#')) continue;
    try {
      const u = new URL(href, finalUrl);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
      const isExt = u.hostname !== pageOriginHost;
      if (isExt) external++;
      else internal++;
      const isNofollow = /\bnofollow\b/i.test(a.getAttribute('rel') || '');
      if (isNofollow) nofollow++;
      const label = text(a).slice(0, 120);
      const key = `${u.href}|${label}`;
      if (!seenLinkKeys.has(key)) {
        seenLinkKeys.add(key);
        links.push({ href: u.href, text: label, external: isExt, nofollow: isNofollow });
      }
    } catch {
      /* ignore bad hrefs */
    }
  }

  const imgEls = Array.from(doc.querySelectorAll('img'));
  const images: ExtractedImage[] = [];
  const imagesMissingAlt: string[] = [];
  for (const img of imgEls) {
    const src = abs(img.getAttribute('src') || img.getAttribute('data-src'));
    const hasAlt = img.hasAttribute('alt');
    const alt = hasAlt ? (img.getAttribute('alt') ?? '') : null;
    if (src) images.push({ src, alt });
    if (!hasAlt && src) imagesMissingAlt.push(src);
  }

  const hreflang = Array.from(doc.querySelectorAll('link[rel="alternate"][hreflang]')).map((l) => ({
    hreflang: l.getAttribute('hreflang') || '',
    href: abs(l.getAttribute('href')) || '',
  }));

  const icons = Array.from(doc.querySelectorAll('link[rel]'))
    .filter((l) => {
      const rel = (l.getAttribute('rel') || '').toLowerCase();
      return /\bicon\b/.test(rel) || rel === 'apple-touch-icon' || rel === 'mask-icon';
    })
    .map((l) => ({
      rel: l.getAttribute('rel') || '',
      href: abs(l.getAttribute('href')) || '',
      sizes: l.getAttribute('sizes') || undefined,
      type: l.getAttribute('type') || undefined,
    }));

  const charsetEl = doc.querySelector('meta[charset]');
  const charset = charsetEl?.getAttribute('charset')?.trim() || null;

  const bodyEl = doc.body && text(doc.body) ? doc.body : doc.documentElement;
  const bodyText = text(bodyEl);

  // Cleaned HTML snapshot fallback for Turndown
  let root: Element | null = bodyEl;
  if (mainOnly && doc.body) {
    root = doc.querySelector('main, [role="main"]') || doc.querySelector('article') || doc.body;
  }
  const clone = (root ? root.cloneNode(true) : doc.createElement('div')) as Element;
  const dropSelector =
    'script, style, noscript, template, iframe, svg, canvas, form, button, input, select, textarea, dialog, [hidden], [aria-hidden="true"]' +
    (mainOnly ? ', nav, header, footer, aside' : '');
  for (const el of clone.querySelectorAll(dropSelector)) el.remove();
  for (const a of clone.querySelectorAll('a[href]')) {
    const resolved = abs(a.getAttribute('href'));
    if (resolved) a.setAttribute('href', escapeAttrValue(resolved));
  }
  for (const img of clone.querySelectorAll('img')) {
    const src = img.getAttribute('src') || img.getAttribute('data-src');
    if (src) img.setAttribute('src', abs(src) || src);
    img.removeAttribute('srcset');
  }

  const h1 = headings.find((h) => h.level === 1)?.text;
  const seo: Seo = {
    url: finalUrl,
    title: doc.title?.trim() || null,
    description: metaBy('name', 'description'),
    keywords: metaBy('name', 'keywords'),
    author: metaBy('name', 'author'),
    robots: metaBy('name', 'robots'),
    canonical: abs(linkRel('canonical')),
    lang: doc.documentElement?.getAttribute('lang') || null,
    charset,
    viewport: metaBy('name', 'viewport'),
    themeColor: metaBy('name', 'theme-color'),
    generator: metaBy('name', 'generator'),
    openGraph: groupMeta('og:'),
    twitter: groupMeta('twitter:'),
    hreflang,
    icons,
    manifest: abs(linkRel('manifest')),
    jsonLd,
    headings,
    stats: {
      wordCount: bodyText ? bodyText.split(' ').length : 0,
      h1Count: headings.filter((h) => h.level === 1).length,
      images: imgEls.length,
      imagesMissingAlt: imagesMissingAlt.length,
      internalLinks: internal,
      externalLinks: external,
      nofollowLinks: nofollow,
    },
    imagesMissingAlt: imagesMissingAlt.slice(0, 50),
  };

  return { seo, html: clone.innerHTML || '', links, images, h1 };
}

export async function fetchAndAnalyzePage(rawUrl: string, options: { mainOnly?: boolean; bypassCache?: boolean } = {}): Promise<FetchedPage> {
  const mainOnly = options.mainOnly ?? true;
  const validated = assertAllowedUrl(rawUrl);
  const cacheKey = `${validated.href}|main=${mainOnly}`;

  if (!options.bypassCache) {
    const hit = cache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(validated.href, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; VaksKit-MCP/0.1; +https://github.com/joe-watson-dev/vakskit)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to fetch ${validated.href}: ${msg}`, { cause: err });
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} while fetching ${validated.href}`);
  }

  const finalUrl = res.url || validated.href;
  assertAllowedUrl(finalUrl); // Guard against redirects to private/local hosts

  const contentType = res.headers.get('content-type') || '';
  const rawHtml = await readResponseWithLimit(res, MAX_BYTES);

  if (!rawHtml.trim()) {
    throw new Error(`Empty response body from ${finalUrl}`);
  }

  const { seo, html, links, images, h1 } = extractDomData(rawHtml, finalUrl, mainOnly);

  let markdown: string | undefined;
  let meta: ArticleMeta | undefined;
  let markdownError: string | undefined;

  try {
    const parsedDoc = parseHTML(rawHtml).document;
    const contentSelector = !mainOnly
      ? 'body'
      : parsedDoc.querySelector('main')
        ? 'main'
        : parsedDoc.querySelector('[role="main"]')
          ? '[role="main"]'
          : undefined;

    const r = await Defuddle(rawHtml, finalUrl, {
      markdown: true,
      useAsync: false,
      contentSelector,
    });
    markdown = r.content;
    meta = {
      author: r.author || undefined,
      published: r.published || undefined,
      site: r.site || undefined,
      image: r.image || undefined,
      wordCount: r.wordCount,
      h1,
    };
  } catch (err) {
    markdownError = err instanceof Error ? err.message : String(err);
    meta = h1 ? { h1 } : undefined;
  }

  const result: FetchedPage = {
    url: finalUrl,
    status: res.status,
    contentType,
    rawHtml,
    page: { seo, html, markdown, meta, markdownError },
    links,
    images,
  };

  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: result });
  return result;
}
