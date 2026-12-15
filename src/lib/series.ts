// Hub mục lục theo bộ (SEO đợt 2) + điều hướng trong bộ + đối chiếu MN ↔ MA.
import { bySuttaOrder, natCmp } from '../config';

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
