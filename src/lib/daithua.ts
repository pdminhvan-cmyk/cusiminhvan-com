import { natCmp } from '../config';
// Gom bài Kinh Đại Thừa theo bộ kinh (theo tiền tố slug).
export interface Series { slug: string; name: string; han: string; unit: string; match: (s: string) => boolean; order?: (s: string) => number; }

const num = (s: string) => { const m = s.match(/-(\d{2})-/); return m ? +m[1] : 0; };

export const daiThuaSeries: Series[] = [
  { slug: 'phap-hoa', name: 'Kinh Diệu Pháp Liên Hoa', han: '妙法蓮華經', unit: 'phẩm',
    match: (s) => s.startsWith('phap-hoa-') || s === 'pham-pho-mon-phap-hoa-t262',
    order: (s) => (s === 'pham-pho-mon-phap-hoa-t262' ? 25 : num(s)) },
  { slug: 'hoa-nghiem', name: 'Kinh Hoa Nghiêm', han: '大方廣佛華嚴經', unit: 'phẩm',
    match: (s) => s.startsWith('hoa-nghiem-') },
  { slug: 'kim-cang', name: 'Kinh Kim Cang Bát-nhã', han: '金剛般若波羅蜜經', unit: 'phần', match: (s) => s.startsWith('kim-cang-bat-nha-') },
  { slug: 'duy-ma-cat', name: 'Kinh Duy-ma-cật', han: '維摩詰所說經', unit: 'phẩm', match: (s) => s.startsWith('duy-ma-cat-') },
  { slug: 'vien-giac', name: 'Kinh Viên Giác', han: '圓覺經', unit: 'chương', match: (s) => s.startsWith('vien-giac-') },
  { slug: 'dia-tang', name: 'Kinh Địa Tạng Bồ Tát Bổn Nguyện', han: '地藏菩薩本願經', unit: 'phần', match: (s) => s.startsWith('dia-tang-') },
  { slug: 'thang-man', name: 'Kinh Thắng Man', han: '勝鬘經', unit: 'phần', match: (s) => s.startsWith('thang-man-') },
  { slug: 'duoc-su', name: 'Kinh Dược Sư', han: '藥師經', unit: 'phần', match: (s) => s.startsWith('duoc-su-') },
  { slug: 'a-di-da', name: 'Kinh A-di-đà', han: '阿彌陀經', unit: 'phần', match: (s) => s.startsWith('a-di-da-') },
  { slug: 'duy-thuc', name: 'Duy Thức từ nguyên bản Phạn', han: '唯識二十論 · 唯識三十頌', unit: 'bài', match: (s) => s.startsWith('duy-thuc-phan-'),
    order: (s) => ['duy-thuc-phan-tong-quan', 'duy-thuc-phan-vimsika-1-10', 'duy-thuc-phan-vimsika-11-22', 'duy-thuc-phan-trimsika-1-4', 'duy-thuc-phan-trimsika-5-8', 'duy-thuc-phan-trimsika-9-16', 'duy-thuc-phan-trimsika-17-30'].indexOf(s) },
  { slug: 'kinh-ngan', name: 'Các kinh ngắn', han: '心經 · 普賢 · 遺教 · 八大人覺 · 十善', unit: 'kinh', match: () => true,
    order: (s) => ['bat-nha-tam-kinh-t251', 'pho-hien-hanh-nguyen-t293', 'di-giao-loi-day-cuoi-t389', 'bat-dai-nhan-giac-t779', 'thap-thien-nghiep-dao-t600'].indexOf(s) + 100 },
];

export function seriesOf(slug: string): Series {
  return daiThuaSeries.find((s) => s.match(slug))!;
}

// Lấy dịch giả từ trường source: "(X dịch)" + "Bản Việt Y"
export function translatorOf(source?: string): string {
  if (!source) return '';
  const han = source.match(/\(([^()]*dịch)\)/)?.[1];
  const viet = source.match(/Bản Việt\s+([^—·;|]+)/)?.[1]?.trim();
  return [han, viet ? `Việt: ${viet}` : ''].filter(Boolean).join(' · ');
}

export function groupDaiThua(posts: any[]) {
  return daiThuaSeries
    .map((s) => {
      const items = posts.filter((p) => seriesOf(p.slug) === s);
      const ord = s.order ?? num;
      items.sort((a, b) => ord(a.slug) - ord(b.slug) || natCmp(a.slug, b.slug));
      return { ...s, posts: items };
    })
    .filter((g) => g.posts.length > 0);
}
