import { getCollection } from 'astro:content';
import { categories, allSubcategories } from '../config';
import { TYPES } from '../lib/glossary';
// Chỉ mục tìm kiếm chung: mọi bài viết + mọi mục tra cứu. Nạp lười bởi components/Search.astro
export async function GET() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const refs = await getCollection('reference');
  const sub = Object.fromEntries(allSubcategories.map((s) => [s.slug, s.name]));
  const cat = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const tl = Object.fromEntries(TYPES.map((t) => [t.key, t.label]));
  // Từ khoá bài viết: các thuật ngữ tra cứu (tên/aliases/pali/sanskrit/han) xuất hiện trong thân bài + mã kinh (MN 10, SN 12.1…)
  const needles = [...new Set(refs.flatMap((e) => [e.data.term, ...e.data.aliases, e.data.pali, e.data.sanskrit, e.data.han, e.data.english])
    .flatMap((s) => (s || '').split(/[,;/]/)).map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 4 || (/[\u3400-\u9fff]/.test(s) && s.length >= 2)))];
  const kw = (body) => {
    const b = body.toLowerCase();
    const refsIn = [...new Set((body.match(/\b(?:DN|MN|SN|AN|Dhp|Sn|MA|SA|EA|DA|T) ?\d+(?:\.\d+)?/g) || []).map((m) => m.replace(/^([A-Za-z]+)(\d)/, '$1 $2')))];
    return [...needles.filter((n) => b.includes(n)), ...refsIn, ...han(body, 4)].join(' ');
  };
  // Cụm chữ Hán ngắn trong thân bài (thuật ngữ được chú Hán), loại trùng
  const han = (body, max) => [...new Set((body.match(/[\u3400-\u9fff]+/g) || []).filter((r) => r.length >= 2 && r.length <= max))];
  const items = [
    ...refs.sort((a, b) => a.data.term.localeCompare(b.data.term, 'vi')).map((e) => {
      const d = e.data;
      return { g: tl[d.type] || 'Tra cứu', t: d.term, u: `/tra-cuu/${e.slug}/`, s: d.summary,
        x: [d.aliases.join(', '), d.pali, d.sanskrit, d.han, d.hanViet, d.english].filter(Boolean).join(' · '), k: han(e.body || '', 8).join(' ') };
    }),
    ...posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()).map((p) => {
      const d = p.data;
      return { g: 'Bài viết · ' + (sub[d.subcategory] || cat[d.category] || 'Khác'), t: d.title, u: `/blog/${p.slug}/`, s: d.description,
        x: [d.work, d.author, d.tags.join(' ')].filter(Boolean).join(' · '), k: kw(p.body || '') };
    }),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
