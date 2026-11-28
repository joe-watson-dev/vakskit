import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { audit, toHtmlTags, toJSON, toMarkdownReport, toTypeScript } from '../../src/lib/exporters';
import {
  buildMarkdown,
  estimateTokens,
  extractMarkdownSection,
  parseMarkdownSections,
  tokenTelemetry,
} from '../../src/lib/markdown-core';
import { seoScore, toImprove } from '../../src/lib/score';
import { DEFAULT_SITE_FILES, fetchSiteFiles } from '../../src/lib/site-files';
import { assertAllowedUrl, fetchAndAnalyzePage } from './fetch-page';

const server = new McpServer({
  name: 'vakskit',
  version: '0.1.0',
});

function summarizeJsonLdTypes(jsonLd: unknown[]): string[] {
  const types = new Set<string>();
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const rec = node as Record<string, unknown>;
    if (rec._invalid === true) {
      types.add('(invalid JSON-LD)');
      return;
    }
    const t = rec['@type'];
    if (typeof t === 'string') types.add(t);
    else if (Array.isArray(t)) t.forEach((v) => typeof v === 'string' && types.add(v));
    if (Array.isArray(rec['@graph'])) rec['@graph'].forEach(walk);
  };
  jsonLd.forEach(walk);
  return [...types];
}

function errorResult(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    isError: true,
    content: [{ type: 'text' as const, text: `VaksKit error: ${message}` }],
  };
}

// 1. Ultra-light page outline (~150-300 tokens) so agents inspect structure before pulling full text
server.tool(
  'vakskit_page_outline',
  'Get an ultra-compact (~150-300 tokens) structural outline of any web page: title, description, SEO score, heading sections with per-section token estimates, and stats. Always call this FIRST before fetching full page Markdown to save tokens.',
  {
    url: z.string().url().describe('Full http:// or https:// URL to inspect.'),
    mainOnly: z.boolean().optional().default(true).describe('Focus Markdown section estimate on main content (default: true).'),
  },
  async ({ url, mainOnly }) => {
    try {
      const fetched = await fetchAndAnalyzePage(url, { mainOnly });
      const md = buildMarkdown(fetched.page, { includeFrontmatter: false });
      const sections = parseMarkdownSections(md).map((s) => ({
        index: s.index,
        level: s.level,
        title: s.title,
        approxTokens: s.approxTokens,
      }));
      const issues = audit(fetched.page.seo);
      const payload = {
        url: fetched.url,
        title: fetched.page.seo.title,
        description: fetched.page.seo.description,
        lang: fetched.page.seo.lang,
        seoScore: seoScore(issues),
        issuesCount: {
          errors: issues.filter((i) => i.level === 'error').length,
          warnings: issues.filter((i) => i.level === 'warn').length,
          info: issues.filter((i) => i.level === 'info').length,
        },
        stats: fetched.page.seo.stats,
        fullMarkdownApproxTokens: estimateTokens(md),
        sections,
        tip: 'Call vakskit_fetch_markdown with section="<index or heading>" to read only the section you need.',
      };
      const out = JSON.stringify(
        {
          ...payload,
          tokenTelemetry: tokenTelemetry(fetched.rawHtml, JSON.stringify(payload)),
        },
        null,
        2
      );
      return { content: [{ type: 'text', text: out }] };
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 2. Clean, token-efficient Markdown extraction with section filtering & media stripping
server.tool(
  'vakskit_fetch_markdown',
  'Extract clean GitHub-flavored Markdown from any web page using Defuddle + VaksKit cleaning (strips nav/clutter/carousels/proxy URLs). Supports section-level reading, image/link stripping, and maxChars truncation, with token-savings telemetry.',
  {
    url: z.string().url().describe('Full http:// or https:// URL to extract.'),
    mainOnly: z.boolean().optional().default(true).describe('Extract only main content, excluding nav/header/footer/aside (default: true).'),
    section: z
      .string()
      .optional()
      .describe('Optional section index (e.g. "2") or case-insensitive heading substring from vakskit_page_outline to return ONLY that section.'),
    maxChars: z
      .number()
      .int()
      .min(200)
      .max(200_000)
      .optional()
      .describe('Optional max character cap on returned Markdown.'),
    stripImages: z.boolean().optional().default(false).describe('Remove Markdown image tags to save additional tokens.'),
    stripLinks: z.boolean().optional().default(false).describe('Convert [label](url) links to plain label text to save additional tokens.'),
    includeFrontmatter: z.boolean().optional().default(true).describe('Include YAML frontmatter metadata at the top (default: true).'),
  },
  async ({ url, mainOnly, section, maxChars, stripImages, stripLinks, includeFrontmatter }) => {
    try {
      const fetched = await fetchAndAnalyzePage(url, { mainOnly });
      const fullMd = buildMarkdown(fetched.page, { includeFrontmatter, stripImages, stripLinks });

      let body = fullMd;
      let sectionNote = '';

      if (section) {
        const matched = extractMarkdownSection(fullMd, section);
        if (!matched) {
          const available = parseMarkdownSections(fullMd).map((s) => `${s.index}. ${'#'.repeat(s.level)} ${s.title} (~${s.approxTokens} tok)`);
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: `Section "${section}" not found on ${fetched.url}.\nAvailable sections:\n${available.join('\n') || '(none)'}`,
              },
            ],
          };
        }
        body = matched.content + '\n';
        sectionNote = ` | section: #${matched.index} "${matched.title}"`;
      }

      let truncatedNote = '';
      if (maxChars && body.length > maxChars) {
        const remaining = body.length - maxChars;
        body = body.slice(0, maxChars).trimEnd() + '\n';
        truncatedNote = `\n> [Truncated: ${remaining} more chars omitted. Pass a larger maxChars or use section="..." from vakskit_page_outline.]\n`;
      }

      const telemetry = tokenTelemetry(fetched.rawHtml, body);
      const footer = `\n---\n_VaksKit telemetry: ~${telemetry.rawHtmlApproxTokens} raw HTML tokens → ~${telemetry.outputApproxTokens} output tokens (${telemetry.savedPercent}% saved, ~${telemetry.tokensSaved} tokens saved)${sectionNote}_\n`;
      return { content: [{ type: 'text', text: body + truncatedNote + footer }] };
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 3. Compact or exportable on-page SEO audit
server.tool(
  'vakskit_seo_audit',
  'Run VaksKit on-page SEO audit on any URL: 0–100 score, prioritized checks (title/description length, canonical mismatch, H1 count, heading level skips, viewport, Open Graph, Twitter cards, missing alt text, JSON-LD validity), and exportable formats.',
  {
    url: z.string().url().describe('Full http:// or https:// URL to audit.'),
    format: z
      .enum(['compact', 'json', 'markdown', 'html_tags', 'typescript'])
      .optional()
      .default('compact')
      .describe('Output format. Use "compact" (default) for minimal tokens in AI agents, or json/markdown/html_tags/typescript for code exports.'),
  },
  async ({ url, format }) => {
    try {
      const fetched = await fetchAndAnalyzePage(url, { mainOnly: true });
      const { seo } = fetched.page;
      const issues = audit(seo);
      const score = seoScore(issues);

      if (format === 'compact') {
        const summary = {
          url: seo.url,
          score,
          toImprove: toImprove(issues),
          issues,
          meta: {
            title: seo.title,
            titleLength: seo.title?.length ?? 0,
            description: seo.description,
            descriptionLength: seo.description?.length ?? 0,
            canonical: seo.canonical,
            robots: seo.robots,
            lang: seo.lang,
            viewport: seo.viewport,
          },
          social: {
            openGraphKeys: Object.keys(seo.openGraph),
            ogImage: seo.openGraph['og:image'] ?? null,
            twitterKeys: Object.keys(seo.twitter),
          },
          jsonLdTypes: summarizeJsonLdTypes(seo.jsonLd),
          stats: seo.stats,
          headings: seo.headings.slice(0, 40).map((h) => `H${h.level}: ${h.text}`),
          imagesMissingAltSample: seo.imagesMissingAlt.slice(0, 10),
        };
        const out = JSON.stringify(
          {
            ...summary,
            tokenTelemetry: tokenTelemetry(fetched.rawHtml, JSON.stringify(summary)),
          },
          null,
          2
        );
        return { content: [{ type: 'text', text: out }] };
      }

      let rendered: string;
      switch (format) {
        case 'json':
          rendered = toJSON(seo);
          break;
        case 'markdown':
          rendered = toMarkdownReport(seo);
          break;
        case 'html_tags':
          rendered = toHtmlTags(seo);
          break;
        case 'typescript':
          rendered = toTypeScript(seo);
          break;
      }

      const telemetry = tokenTelemetry(fetched.rawHtml, rendered);
      const header = `// VaksKit SEO score: ${score}/100 (${toImprove(issues)} to improve) | ~${telemetry.rawHtmlApproxTokens} raw HTML tokens → ~${telemetry.outputApproxTokens} output tokens (${telemetry.savedPercent}% saved)\n`;
      return { content: [{ type: 'text', text: header + rendered }] };
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 4. AI & crawler site files (/llms.txt, /llms-full.txt, /robots.txt, /sitemap.xml)
server.tool(
  'vakskit_site_files',
  'Detect and read well-known AI & crawler files at a site root (/llms.txt, /llms-full.txt, /robots.txt, /sitemap.xml), filtering out SPA HTML fallbacks. Checking /llms.txt first can save massive tokens on docs sites.',
  {
    url: z.string().url().describe('Any URL on the target site (origin will be extracted automatically).'),
    files: z
      .array(z.enum(['llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml']))
      .optional()
      .describe('Specific files to check. Defaults to all four.'),
    maxCharsPerFile: z
      .number()
      .int()
      .min(200)
      .max(100_000)
      .optional()
      .default(8000)
      .describe('Max characters returned per found file (default: 8000).'),
  },
  async ({ url, files, maxCharsPerFile }) => {
    try {
      const validated = assertAllowedUrl(url);
      const targetFiles = files?.length ? files : DEFAULT_SITE_FILES;
      const results = await fetchSiteFiles(validated.href, targetFiles);
      const formatted = results.map((f) => ({
        name: f.name,
        url: f.url,
        found: f.found,
        status: f.status,
        totalChars: f.content.length,
        approxTokens: estimateTokens(f.content),
        truncated: f.content.length > maxCharsPerFile,
        content: f.found ? f.content.slice(0, maxCharsPerFile) : undefined,
      }));
      return { content: [{ type: 'text', text: JSON.stringify(formatted, null, 2) }] };
    } catch (err) {
      return errorResult(err);
    }
  }
);

// 5. Targeted structured extraction (zero wasted tokens on unneeded fields)
server.tool(
  'vakskit_extract_structured',
  'Extract ONLY specific structured slices from a web page (meta, openGraph, twitter, jsonLd, headings, links, images, hreflang, icons) with item limits and token telemetry.',
  {
    url: z.string().url().describe('Full http:// or https:// URL to inspect.'),
    pick: z
      .array(z.enum(['meta', 'openGraph', 'twitter', 'jsonLd', 'headings', 'links', 'images', 'hreflang', 'icons']))
      .min(1)
      .describe('Exact data slices to return.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(500)
      .optional()
      .default(50)
      .describe('Max items for list fields like links, images, headings (default: 50).'),
  },
  async ({ url, pick, limit }) => {
    try {
      const fetched = await fetchAndAnalyzePage(url, { mainOnly: true });
      const { seo } = fetched.page;
      const data: Record<string, unknown> = { url: fetched.url };

      for (const slice of pick) {
        switch (slice) {
          case 'meta':
            data.meta = {
              title: seo.title,
              description: seo.description,
              keywords: seo.keywords,
              author: seo.author,
              robots: seo.robots,
              canonical: seo.canonical,
              lang: seo.lang,
              charset: seo.charset,
              viewport: seo.viewport,
              themeColor: seo.themeColor,
              generator: seo.generator,
              manifest: seo.manifest,
            };
            break;
          case 'openGraph':
            data.openGraph = seo.openGraph;
            break;
          case 'twitter':
            data.twitter = seo.twitter;
            break;
          case 'jsonLd':
            data.jsonLd = seo.jsonLd;
            break;
          case 'headings':
            data.headings = seo.headings.slice(0, limit);
            break;
          case 'links':
            data.links = {
              total: fetched.links.length,
              items: fetched.links.slice(0, limit),
            };
            break;
          case 'images':
            data.images = {
              total: fetched.images.length,
              missingAltCount: seo.stats.imagesMissingAlt,
              items: fetched.images.slice(0, limit),
            };
            break;
          case 'hreflang':
            data.hreflang = seo.hreflang;
            break;
          case 'icons':
            data.icons = seo.icons;
            break;
        }
      }

      const out = JSON.stringify(
        {
          ...data,
          tokenTelemetry: tokenTelemetry(fetched.rawHtml, JSON.stringify(data)),
        },
        null,
        2
      );
      return { content: [{ type: 'text', text: out }] };
    } catch (err) {
      return errorResult(err);
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('VaksKit MCP fatal error:', err);
  process.exit(1);
});
