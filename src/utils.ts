export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
}
export function isoDate(d: Date): string {
  return new Date(d).toISOString();
}
export function readingTime(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

// Slug hóa tiếng Việt cho URL tag
export function slugify(s: string): string {
  return s
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-').replace(/-+/g, '-');
}

// Gom mọi tag của 1 bài: tags[] + tác giả + tác phẩm (kèm loại)
export function collectTags(data: any): { label: string; kind: string }[] {
  const out: { label: string; kind: string }[] = [];
  if (data.work) out.push({ label: data.work, kind: 'Tác phẩm' });
  if (data.author) out.push({ label: data.author, kind: 'Tác giả' });
  for (const t of data.tags ?? []) out.push({ label: t, kind: 'Chủ đề' });
  return out;
}

// Trang /tag/<slug>/ chỉ sinh khi thẻ có >= 2 bài HOẶC có bài index:true.
// Thẻ chỉ gắn 1 bài index:false (kho kinh/luận) bỏ trang để giữ dist < 20.000 file (giới hạn Cloudflare Pages).
export function tagPageSlugs(posts: any[]): Set<string> {
  const m = new Map<string, { n: number; idx: boolean }>();
  for (const p of posts) for (const { label } of collectTags(p.data)) {
    const s = slugify(label); const v = m.get(s) ?? { n: 0, idx: false };
    v.n++; if (p.data.index !== false) v.idx = true; m.set(s, v);
  }
  return new Set([...m].filter(([, v]) => v.n >= 2 || v.idx).map(([s]) => s));
}

// ===== Thứ tự loạt bài (series) cho trang tag / chủ đề / mục lục =====
// Ưu tiên frontmatter `order`; sau đó số trong slug (mil3-1a, mn10, an4-170, ...-chuong-12) hoặc tiêu đề
// ("Phẩm 3", "Chương XII", "Hồi hai", "Bài 5"). Nhóm không phải loạt bài giữ thứ tự cũ.
const VN_NUM: Record<string, number> = { 'một': 1, 'nhất': 1, 'hai': 2, 'nhị': 2, 'ba': 3, 'tam': 3, 'bốn': 4, 'tư': 4, 'tứ': 4, 'năm': 5, 'ngũ': 5, 'sáu': 6, 'lục': 6, 'bảy': 7, 'thất': 7, 'tám': 8, 'bát': 8, 'chín': 9, 'cửu': 9, 'mười': 10, 'thập': 10 };
const roman = (s: string) => { const v: any = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; s = s.toLowerCase(); for (let i = 0; i < s.length; i++) { const a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; };
const SER_WORD = /(?:^|[\s(:–-])(chương|phẩm|hồi|phần|quyển|bài|tập|kỳ|tiết|đoạn|kinh số|số)\s+(\d+|[ivxlc]+\b|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|nhất|nhị|tam|tứ|ngũ|lục|thất|bát|cửu|thập)/i;
export function seriesKey(p: any): (number | string)[] | null {
  const m = String(p.slug).match(/^([a-z]+)(\d+(?:[-.]\d+)*)([a-z])?(?=-|$)/);
  if (m) return [m[1], ...m[2].split(/[-.]/).map(Number), m[3] || ''];
  const t = String(p.data?.title || '').toLowerCase().match(SER_WORD);
  if (t) { const w = t[2]; const n = /^\d+$/.test(w) ? +w : VN_NUM[w] ?? roman(w); return ['~' + t[1], n]; }
  const s = String(p.slug).match(/-(?:chuong|pham|hoi|phan|quyen|bai|tap|ky)-(\d+)(?:-|$)/) || String(p.slug).match(/^[a-z-]+?-(\d+)(?:-|$)/);
  return s ? ['~', +s[1]] : null;
}
const _c = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
function cmpKey(a: any[], b: any[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? -1, y = b[i] ?? -1;
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    return _c.compare(String(x), String(y));
  }
  return 0;
}
export function seriesCmp(a: any, b: any) {
  const oa = a.data?.order, ob = b.data?.order;
  if (oa != null && ob != null) return +oa - +ob || _c.compare(a.slug, b.slug);
  if (oa != null) return -1; if (ob != null) return 1;
  const ka = seriesKey(a), kb = seriesKey(b);
  if (ka && kb) return cmpKey(ka, kb) || _c.compare(a.slug, b.slug);
  if (ka) return -1; if (kb) return 1;
  return _c.compare(a.slug, b.slug);
}
// Sắp theo loạt nếu >= 60% bài (tối thiểu 2) có order/số thứ tự; ngược lại giữ `fallback`.
export function sortSeries<T extends { slug: string; data: any }>(posts: T[], fallback: (a: T, b: T) => number): T[] {
  const n = posts.filter((p) => p.data?.order != null || seriesKey(p)).length;
  return [...posts].sort(n >= 2 && n >= posts.length * 0.6 ? (a, b) => seriesCmp(a, b) || fallback(a, b) : fallback);
}
