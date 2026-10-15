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
    { label: 'vu.ai.vn', url: 'https://vu.ai.vn' },
  ],
  social: {
    youtube: 'https://www.youtube.com/@cusiminhvan-com',
  },
};

// Danh mục bài viết / luận giải
export const categories = [
  { slug: 'kinh-dien', name: 'Kinh điển', desc: 'Kinh Phật, bản dịch và chú giải, trích nguyên văn có đối chiếu.' },
  { slug: 'phat-hoc', name: 'Phật học', desc: 'Giáo lý căn bản, khái niệm và luận giải dễ hiểu.' },
  { slug: 'tu-tap', name: 'Tu tập', desc: 'Thiền, chánh niệm và ứng dụng Phật pháp vào đời sống.' },
];

// Các kho nội dung chính (trang chủ)
export const collectionsNav = [
  { icon: '📜', title: 'Kinh điển', desc: 'Trích dẫn kinh với nguyên văn Việt – Hán – Pāḷi, đối chiếu nguồn.', link: '/blog/category/kinh-dien/' },
  { icon: '📖', title: 'Bài viết', desc: 'Luận giải, Phật học ứng dụng và ghi chép tu học.', link: '/blog/' },
  { icon: '🧭', title: 'Thuật ngữ', desc: 'Từ điển thuật ngữ Phật học tra cứu nhanh.', link: '/thuat-ngu/' },
];

export function categoryName(slug: string) {
  return categories.find((c) => c.slug === slug)?.name ?? slug;
}
