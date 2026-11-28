export type SiteFile = { name: string; url: string; found: boolean; status: number; content: string };

export const DEFAULT_SITE_FILES = ['llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml'] as const;

export type SiteFileName = (typeof DEFAULT_SITE_FILES)[number];

/** Fetch well-known files at the site root: llms.txt, llms-full.txt, robots.txt, sitemap.xml. */
export async function fetchSiteFiles(
  pageUrl: string,
  names: readonly string[] = DEFAULT_SITE_FILES,
  timeoutMs = 10000
): Promise<SiteFile[]> {
  let origin: string;
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return [];
  }
  if (!origin.startsWith('http')) return [];
  return Promise.all(
    names.map(async (name) => {
      const url = `${origin}/${name}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const r = await fetch(url, { credentials: 'omit', redirect: 'follow', signal: controller.signal });
        const type = r.headers.get('content-type') || '';
        // Many sites answer every path with their HTML app shell; that's not a real file.
        const isHtml = type.includes('text/html');
        const content = r.ok && !isHtml ? await r.text() : '';
        return { name, url, status: r.status, found: r.ok && !isHtml && content.trim().length > 0, content };
      } catch {
        return { name, url, status: 0, found: false, content: '' };
      } finally {
        clearTimeout(timer);
      }
    })
  );
}
