import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const base = (site?.toString() ?? 'https://kits.vakaks.com').replace(/\/$/, '');
  const features = await getCollection('features');
  const releases = await getCollection('releases');
  const today = new Date().toISOString().split('T')[0];

  const urls = [
    { loc: `${base}/`, priority: '1.0', changefreq: 'weekly' },
    { loc: `${base}/features`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${base}/releases`, priority: '0.9', changefreq: 'weekly' },
    { loc: `${base}/privacy`, priority: '0.4', changefreq: 'yearly' },
    ...features.map((f) => ({
      loc: `${base}/features/${f.id}`,
      priority: '0.8',
      changefreq: 'monthly',
    })),
    ...releases.map((r) => ({
      loc: `${base}/releases/${r.id}`,
      priority: '0.7',
      changefreq: 'monthly',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
