import { getCollection } from 'astro:content';
import { site, categories } from '../config';
import { GROUPS, TERM_GROUPS } from '../lib/glossary';
import { groupDaiThua } from '../lib/daithua';

export async function GET() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  let refs = [];
  try { refs = await getCollection('reference'); } catch { refs = []; }
  const staticPaths = ['', 'blog', 'kinh-sach', 'phap-am', 'gioi-thieu', 'tim-kiem', 'tra-cuu'];
  const urls = [];
  const now = new Date().toISOString();

  for (const p of staticPaths) {
    urls.push({ loc: `${site.url}/${p}${p ? '/' : ''}`, priority: p === '' ? '1.0' : '0.7', lastmod: now });
  }
  for (const c of categories.filter((c) => posts.some((p) => p.data.category === c.slug))) {
    urls.push({ loc: `${site.url}/blog/category/${c.slug}/`, priority: '0.6', lastmod: now });
  }
  // subcategories (suy ra tu bai viet)
  const subs = [...new Set(posts.map((p) => p.data.subcategory).filter(Boolean))];
  for (const s of subs) {
    urls.push({ loc: `${site.url}/blog/subcategory/${s}/`, priority: '0.6', lastmod: now });
  }
  // trang bo Kinh Dai Thua
  for (const g of groupDaiThua(posts.filter((p) => p.data.subcategory === 'kinh-dai-thua'))) {
    urls.push({ loc: `${site.url}/blog/kinh-dai-thua/${g.slug}/`, priority: '0.7', lastmod: now });
  }
  for (const post of posts) {
    const lm = (post.data.updatedDate ?? post.data.pubDate);
    urls.push({ loc: `${site.url}/blog/${post.slug}/`, priority: '0.8', lastmod: new Date(lm).toISOString() });
  }
  for (const g of GROUPS.filter((g) => refs.some((r) => g.types.includes(r.data.type) || (r.data.types || []).some((t) => g.types.includes(t))))) {
    urls.push({ loc: `${site.url}/tra-cuu/nhom/${g.slug}/`, priority: '0.6', lastmod: now });
  }
  for (const g of TERM_GROUPS.filter((g) => refs.some((r) => r.data.group === g.slug))) {
    urls.push({ loc: `${site.url}/tra-cuu/giao-ly/${g.slug}/`, priority: '0.6', lastmod: now });
  }
  // trang tra cuu (reference)
  for (const r of refs) {
    const lm = r.data.updated ? new Date(r.data.updated).toISOString() : now;
    urls.push({ loc: `${site.url}/tra-cuu/${r.slug}/`, priority: '0.5', lastmod: lm });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`).join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
