export const site = {
  name: 'Cư sĩ Minh Vân',
  domain: 'cusiminhvan.com',
  url: 'https://cusiminhvan.com',
  tagline: 'Ghi chép & luận giải Phật học',
  description:
    'Trang Phật học của Cư sĩ Minh Vân (Nguyễn Ngọc Vũ) — ghi chép, luận giải và trích dẫn kinh điển với nguyên văn tiếng Việt, chữ Hán và Pāḷi, đối chiếu nguồn SuttaCentral và bản dịch HT. Thích Minh Châu.',
  email: 'admin@cusiminhvan.com',
  author: { name: 'Cư sĩ Minh Vân (Nguyễn Ngọc Vũ)' },
  // Mạng lưới site cùng chủ (cross-link rel=me)
  network: [
    { label: 'nguyenngocvu.com', url: 'https://nguyenngocvu.com' },
    { label: 'khatsi.com', url: 'https://khatsi.com' },
  ],
  social: {
    youtube: 'https://www.youtube.com/@cusiminhvan-com',
  },
};

// Danh mục bài viết / luận giải
export const categories = [
  { slug: 'kinh-dien', name: 'Tam Tạng Thánh Điển', desc: 'Kinh – Luật – Luận: nguyên văn, bản dịch và chú giải, trích dẫn có đối chiếu.' },
  { slug: 'kien-thuc-bo-tro', name: 'Kiến thức bổ trợ', desc: 'Kiến thức nền giúp đọc kinh: lịch sử, địa danh, nhân vật, khái niệm và bối cảnh Phật giáo.' },
  { slug: 'video-chia-se', name: 'Video chia sẻ', desc: 'Video bài giảng, chia sẻ Phật pháp kèm ghi chú và trích dẫn.' },
];

// Các kho nội dung chính (trang chủ)
export const collectionsNav = [
  { icon: '📜', title: 'Tam Tạng Thánh Điển', desc: 'Kinh – Luật – Luận: nguyên văn Việt – Hán – Pāḷi, đối chiếu nguồn.', link: '/blog/category/kinh-dien/' },
  { icon: '📖', title: 'Bài viết', desc: 'Luận giải, Phật học ứng dụng và ghi chép tu học.', link: '/blog/' },
  { icon: '🧭', title: 'Tra cứu', desc: 'Thuật ngữ, địa danh, nhân vật, thời điểm, tác phẩm, tác giả, giảng sư — tra cứu nhanh.', link: '/thuat-ngu/' },
];

// Sub-category nằm trong một category (vd Kinh Trung Bộ trong Kinh điển)
export const subcategories: Record<string, { slug: string; name: string; desc: string }[]> = {
  'kinh-dien': [
    { slug: 'kinh-trung-bo', name: 'Kinh Trung Bộ', desc: 'Majjhima Nikāya — Trung Bộ Kinh: các bài kinh độ dài trung bình trong tạng Pāḷi.' },
    { slug: 'trung-a-ham', name: 'Trung A-hàm', desc: 'Madhyama Āgama (中阿含) — Trung A-hàm thuộc Hán tạng, tương đương Trung Bộ của tạng Pāḷi.' },
    { slug: 'kinh-phap-cu', name: 'Kinh Pháp Cú', desc: 'Dhammapada — Kinh Pháp Cú: 423 câu kệ thuộc Tiểu Bộ, tạng Pāḷi; đối chiếu Pháp Cú kinh (法句經) Hán tạng.' },
  ],
};

export function categoryName(slug: string) {
  return categories.find((c) => c.slug === slug)?.name ?? slug;
}

export function subcategoryName(slug: string) {
  for (const subs of Object.values(subcategories)) {
    const s = subs.find((x) => x.slug === slug);
    if (s) return s.name;
  }
  return slug;
}

export const allSubcategories = Object.values(subcategories).flat();


// Thứ tự kinh: lấy mã kinh trong slug (mn1, ma106, dhp183...) → số; bài không có mã xếp cuối.
export function suttaOrder(slug: string): number {
  const m = slug.match(/(?:^|-)(?:mn|ma|dn|da|sn|sa|an|ea|dhp|snp|ud|iti|thag|thig)(\d+)/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
}
export function bySuttaOrder(a: { slug: string }, b: { slug: string }) {
  return suttaOrder(a.slug) - suttaOrder(b.slug) || a.slug.localeCompare(b.slug);
}
