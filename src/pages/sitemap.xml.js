import { getCollection } from 'astro:content';
import { execSync } from 'node:child_process';
import { site, categories } from '../config';
import { GROUPS, TERM_GROUPS } from '../lib/glossary';
import { groupDaiThua } from '../lib/daithua';

// lastmod THẬT (không dùng thời điểm build — Google bỏ qua lastmod nếu đổi mỗi lần build):
//  - bài: updatedDate ?? pubDate
//  - trang tra cứu: `updated` ?? ngày commit git cuối của file
//  - trang tổng hợp (trang chủ, category, subcategory, nhóm): lastmod lớn nhất trong các mục con
// Không xuất <priority> (Google bỏ qua). Trang /tag/* không có trong sitemap (nhiều tag mỏng, noindex).

function gitDates(dir) {
  const map = new Map();
  try {
    const out = execSync(`git log --format=@%cI --name-only -- ${dir}`, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
    let cur = null;
    for (const line of out.split(/\r?\n/)) {
      if (line.startsWith('@')) cur = line.slice(1);
      else if (line && cur) {
        const slug = line.split('/').pop().replace(/\.mdx?$/, '');
        if (!map.has(slug)) map.set(slug, cur); // log mới nhất trước
      }
    }
  } catch {}
  return map;
}
const iso = (d) => (d ? new Date(d).toISOString() : null);
const maxDate = (arr) => {
  const ts = arr.filter(Boolean).map((d) => new Date(d).valueOf()).filter((n) => !isNaN(n));
  return ts.length ? new Date(Math.max(...ts)).toISOString() : null;
};

export async function GET() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  let refs = [];
  try { refs = await getCollection('reference'); } catch { refs = []; }
  const postLm = (p) => iso(p.data.updatedDate ?? p.data.pubDate);
  const refGit = gitDates('src/content/reference');
  const refLm = (r) => iso(r.data.updated) ?? refGit.get(r.slug) ?? null;

  const allPostsLm = maxDate(posts.map(postLm));
  const allRefsLm = maxDate(refs.map(refLm));
  const urls = [];
  const add = (path, lastmod) => urls.push({ loc: `${site.url}${path}`, lastmod });

  add('/', maxDate([allPostsLm, allRefsLm]));
  add('/blog/', allPostsLm);
  for (const p of ['kinh-sach', 'phap-am', 'video', 'gioi-thieu', 'tim-kiem']) add(`/${p}/`, null);
  add('/tra-cuu/', allRefsLm);
  // hub mục lục (đợt 2)
  const hubDefs = [
    ['/kinh-trung-bo/', (p) => p.data.subcategory === 'kinh-trung-bo'],
    ['/trung-a-ham/', (p) => p.data.subcategory === 'trung-a-ham'],
    ['/truong-a-ham/', (p) => p.data.subcategory === 'truong-a-ham'],
    ['/tang-nhat-a-ham/', (p) => p.data.subcategory === 'tang-nhat-a-ham'],
    ['/kinh-phap-cu/', (p) => p.data.subcategory === 'kinh-phap-cu'],
    ['/khai-luan/', (p) => p.data.subcategory === 'khai-luan-phat-hoc'],
  ];
  const HUBS_LIVE = true;
  if (HUBS_LIVE) for (const [path, fn] of hubDefs) {
    const ps = posts.filter(fn);
    if (ps.length) add(path, maxDate(ps.map(postLm)));
  }

  for (const c of categories) {
    const ps = posts.filter((p) => p.data.category === c.slug);
    if (ps.length) add(`/blog/category/${c.slug}/`, maxDate(ps.map(postLm)));
  }
  // 4 subcategory đã có hub: canonical -> hub, không đưa vào sitemap
  const hubSubs = new Set(['kinh-trung-bo', 'trung-a-ham', 'truong-a-ham', 'tang-nhat-a-ham', 'kinh-phap-cu', 'khai-luan-phat-hoc']);
  const subs = [...new Set(posts.map((p) => p.data.subcategory).filter(Boolean))].filter((s) => !hubSubs.has(s));
  for (const s of subs) {
    add(`/blog/subcategory/${s}/`, maxDate(posts.filter((p) => p.data.subcategory === s).map(postLm)));
  }
  for (const g of groupDaiThua(posts.filter((p) => p.data.subcategory === 'kinh-dai-thua'))) {
    add(`/blog/kinh-dai-thua/${g.slug}/`, maxDate(g.posts.map(postLm)));
  }
  // bài index:false (kho kinh/luận đăng nhưng chưa mở index) KHÔNG vào sitemap
  for (const post of posts.filter((p) => p.data.index !== false)) add(`/blog/${post.slug}/`, postLm(post));

  for (const g of GROUPS) {
    const rs = refs.filter((r) => g.types.includes(r.data.type) || (r.data.types || []).some((t) => g.types.includes(t)));
    if (rs.length) add(`/tra-cuu/nhom/${g.slug}/`, maxDate(rs.map(refLm)));
  }
  for (const g of TERM_GROUPS) {
    const rs = refs.filter((r) => r.data.group === g.slug);
    if (rs.length) add(`/tra-cuu/giao-ly/${g.slug}/`, maxDate(rs.map(refLm)));
  }
  for (const r of refs) add(`/tra-cuu/${r.slug}/`, refLm(r));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n  </url>`).join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
