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
