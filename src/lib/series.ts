// Hub mục lục theo bộ (SEO đợt 2) + điều hướng trong bộ + đối chiếu MN ↔ MA.
import { bySuttaOrder, natCmp } from '../config';
import { seriesCmp } from '../utils';

export type Hub = { path: string; sub: string; name: string; short: string; code?: string };
export const HUBS: Hub[] = [
  { path: '/kinh-trung-bo/', sub: 'kinh-trung-bo', name: 'Kinh Trung Bộ (Majjhima Nikāya)', short: 'Kinh Trung Bộ', code: 'MN' },
  { path: '/trung-a-ham/', sub: 'trung-a-ham', name: 'Trung A-hàm (Madhyama Āgama)', short: 'Trung A-hàm', code: 'MA' },
  { path: '/truong-a-ham/', sub: 'truong-a-ham', name: 'Trường A-hàm (Dīrgha Āgama)', short: 'Trường A-hàm', code: 'DA' },
  { path: '/tang-nhat-a-ham/', sub: 'tang-nhat-a-ham', name: 'Tăng Nhất A-hàm (Ekottarika Āgama)', short: 'Tăng Nhất A-hàm', code: 'EA' },
  { path: '/kinh-phap-cu/', sub: 'kinh-phap-cu', name: 'Kinh Pháp Cú (Dhammapada)', short: 'Kinh Pháp Cú', code: 'DHP' },
  { path: '/khai-luan/', sub: 'khai-luan-phat-hoc', name: 'Khái luận Phật học', short: 'Khái luận Phật học' },
];
export const hubOf = (sub?: string) => HUBS.find((h) => h.sub === sub);

const pcNum = (s: string) => { const m = s.match(/^phap-cu-(\d+)/); return m ? parseInt(m[1], 10) : null; };
export function seriesSort(a: any, b: any) {
  const pa = pcNum(a.slug), pb = pcNum(b.slug);
  if (pa !== null && pb !== null) return pa - pb || natCmp(a.slug, b.slug);
  return bySuttaOrder(a, b);
}

// 26 phẩm Pháp Cú (bản HT. Thích Minh Châu) — [số kệ đầu, số kệ cuối, tên]
export const DHP_VAGGA: [number, number, string][] = [
  [1, 20, 'Phẩm Song Yếu'], [21, 32, 'Phẩm Không Phóng Dật'], [33, 43, 'Phẩm Tâm'], [44, 59, 'Phẩm Hoa'],
  [60, 75, 'Phẩm Ngu'], [76, 89, 'Phẩm Hiền Trí'], [90, 99, 'Phẩm A-la-hán'], [100, 115, 'Phẩm Ngàn'],
  [116, 128, 'Phẩm Ác'], [129, 145, 'Phẩm Hình Phạt'], [146, 156, 'Phẩm Già'], [157, 166, 'Phẩm Tự Ngã'],
  [167, 178, 'Phẩm Thế Gian'], [179, 196, 'Phẩm Phật Đà'], [197, 208, 'Phẩm An Lạc'], [209, 220, 'Phẩm Hỷ Ái'],
  [221, 234, 'Phẩm Phẫn Nộ'], [235, 255, 'Phẩm Cấu Uế'], [256, 272, 'Phẩm Pháp Trụ'], [273, 289, 'Phẩm Đạo'],
  [290, 305, 'Phẩm Tạp'], [306, 319, 'Phẩm Địa Ngục'], [320, 333, 'Phẩm Voi'], [334, 359, 'Phẩm Tham Ái'],
  [360, 382, 'Phẩm Tỷ-kheo'], [383, 423, 'Phẩm Bà-la-môn'],
];
export const dhpNum = pcNum;

const mnNum = (s: string) => { const m = s.match(/^mn(\d+)-/); return m ? parseInt(m[1], 10) : null; };
// Ánh xạ MA → MN lấy từ chính bài MA ("tương đương MN2" trong title/description/tóm tắt)
export function buildParallels(posts: any[]) {
  const mnBy = new Map<number, any>();
  for (const p of posts) { const n = mnNum(p.slug); if (n !== null && p.data.subcategory === 'kinh-trung-bo') mnBy.set(n, p); }
  const ma2mn = new Map<string, any[]>(), mn2ma = new Map<string, any[]>();
  for (const p of posts) {
    if (p.data.subcategory !== 'trung-a-ham') continue;
    const head = `${p.data.title} ${p.data.description} ${(p.body || '').slice(0, 3000)}`;
    const nums = new Set<number>();
    for (const m of head.matchAll(/tương đương\s*\[?\s*MN\s?(\d+)/gi)) nums.add(parseInt(m[1], 10));
    for (const n of nums) {
      const mn = mnBy.get(n); if (!mn) continue;
      ma2mn.set(p.slug, [...(ma2mn.get(p.slug) || []), mn]);
      mn2ma.set(mn.slug, [...(mn2ma.get(mn.slug) || []), p]);
    }
  }
  return { ma2mn, mn2ma };
}

// ===== Mục lục tác phẩm (dùng CHUNG cho trang /tra-cuu/<tác phẩm>/ và bài trước/sau trong bài) =====
const normT = (s: any) => String(s || '').toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim();
// số thứ tự lấy từ slug: <tiền tố bộ>-[dieu-|chuong-|pham-…]<số>-…; chỉ tiền tố chiếm đa số trong tác phẩm mới vào chuỗi đọc
const SNUM = /^([a-z0-9-]+?)-(?:dieu-|chuong-|pham-|phan-|quyen-|bai-|hoi-|chuyen-|kinh-)?(\d+)(?:-|$)/;
export function workToc(ref: any, blog: any[]) {
  const d = ref.data;
  if (d.readingOrder && d.readingOrder.length) {
    const by = new Map(blog.filter((p) => !p.data.draft).map((p) => [p.slug, p]));
    const main = d.readingOrder.map((x: string) => by.get(x)).filter(Boolean);
    const ms = new Set(d.readingOrder);
    const other = (d.posts || []).map((x: any) => by.get(x.slug)).filter((x: any) => x && !ms.has(x.slug));
    return { main, other };
  }
  const keys = new Set([d.term, ...(d.aliases || [])].map(normT).filter((k) => k.length > 3));
  const own = new Set((d.posts || []).map((p: any) => p.slug));
  const ps = blog.filter((p) => !p.data.draft && (own.has(p.slug) || (p.data.tags || []).some((t: string) => keys.has(normT(t)))));
  // loạt bài mã slug kiểu mil3-1a, mn10, an4-170: natural sort như trang tag (seriesCmp)
  const coded = ps.filter((p) => p.data.order != null || /^[a-z]+\d+(?:[-.]\d+)*[a-z]?(?=-|$)/.test(p.slug));
  if (coded.length >= 2 && coded.length >= ps.length * 0.6) {
    const cs = new Set(coded);
    return { main: [...coded].sort(seriesCmp), other: ps.filter((p) => !cs.has(p)).sort((a, b) => natCmp(a.data.title, b.data.title)) };
  }
  const cnt = new Map<string, number>();
  for (const p of ps) { const m = p.slug.match(SNUM); if (m) cnt.set(m[1], (cnt.get(m[1]) || 0) + 1); }
  const top = [...cnt].sort((x, y) => y[1] - x[1])[0];
  const pre = top && top[1] >= 2 ? top[0] : null;
  const cls = (p: any): [number, number] => {
    const t = (p.data.title || '').toLowerCase();
    if (p.data.order != null) return [1, +p.data.order];
    if (/lời tựa|tự thuật|tự tựa/.test(t)) return [0, 0];
    const m = p.slug.match(SNUM);
    if (pre && m && m[1] === pre) return [1, +m[2]];
    if (pre && p.slug.startsWith(pre + '-') && /phần kết|lời bạt|đoạn kết/.test(t)) return [2, 0];
    return [3, 0];
  };
  const items = ps.map((p) => ({ p, k: cls(p) }));
  const main = items.filter((x) => x.k[0] < 3).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || natCmp(a.p.slug, b.p.slug)).map((x) => x.p);
  const other = items.filter((x) => x.k[0] === 3).sort((a, b) => natCmp(a.p.data.title, b.p.data.title)).map((x) => x.p);
  return { main, other };
}
const isWorkRef = (r: any) => r.data.type === 'tac-pham' || (r.data.types || []).includes('tac-pham');
// chuỗi đọc chứa bài (null nếu bài không thuộc phần nguyên tác của tác phẩm nào)
let _chains: any[][] | null = null;
export function workChainOf(slug: string, refs: any[], blog: any[]) {
  if (!_chains) _chains = refs.filter(isWorkRef).map((r) => workToc(r, blog).main);
  return _chains.find((m) => m.some((p) => p.slug === slug)) || null;
  for (const r of refs.filter(isWorkRef)) { const { main } = workToc(r, blog); if (main.some((p) => p.slug === slug)) return main; }
  return null;
}

// Mục lục tác phẩm cho trang tác giả/nhân vật/giảng sư: nhóm theo trường work, mỗi nhóm sắp bằng workToc
export function authorToc(ref: any, blog: any[]) {
  const d = ref.data;
  const keys = new Set([d.term, ...(d.aliases || [])].map(normT).filter((k) => k.length > 3));
  const ps = blog.filter((p) => !p.data.draft && (p.data.tags || []).some((t: string) => keys.has(normT(t))));
  const g = new Map<string, any[]>();
  for (const p of ps) { const k = String(p.data.work || '').split(/[(,;:—–]| - /)[0].trim() || 'Khác'; g.set(k, [...(g.get(k) || []), p]); }
  const groups: { name: string; posts: any[] }[] = [], misc: any[] = [];
  for (const [name, arr] of g) {
    if (arr.length < 2) { misc.push(...arr); continue; }
    const fake = { data: { term: name, aliases: [], posts: arr.map((p) => ({ slug: p.slug })) } };
    const t = workToc(fake, arr);
    groups.push({ name, posts: [...t.main, ...t.other] });
  }
  groups.sort((a, b) => b.posts.length - a.posts.length || natCmp(a.name, b.name));
  if (misc.length) groups.push({ name: 'Tác phẩm, bài khác', posts: misc.sort((a, b) => natCmp(a.data.title, b.data.title)) });
  return groups;
}
