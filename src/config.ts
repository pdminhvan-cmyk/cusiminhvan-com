// email, mạng xã hội, "cùng hệ thống": sửa trong src/data/footer.json (cusi-admin sửa file này)
import footer from './data/footer.json';

export const site = {
  name: 'Cư sĩ Minh Vân',
  domain: 'cusiminhvan.com',
  url: 'https://cusiminhvan.com',
  tagline: 'Ghi chép & luận giải Phật học',
  description:
    'Trang Phật học của Cư sĩ Minh Vân (Nguyễn Ngọc Vũ) — ghi chép, luận giải và trích dẫn kinh điển với nguyên văn tiếng Việt, chữ Hán và Pāḷi, đối chiếu nguồn SuttaCentral và bản dịch HT. Thích Minh Châu.',
  email: footer.email,
  author: { name: 'Cư sĩ Minh Vân (Nguyễn Ngọc Vũ)' },
  // Mạng lưới site cùng chủ (cross-link rel=me)
  network: footer.network,
  social: footer.social,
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
  { icon: '🧭', title: 'Tra cứu', desc: 'Thuật ngữ, địa danh, nhân vật, thời điểm, tác phẩm, tác giả, giảng sư — tra cứu nhanh.', link: '/tra-cuu/' },
];

// Sub-category nằm trong một category (vd Kinh Trung Bộ trong Kinh điển)
export const subcategories: Record<string, { slug: string; name: string; desc: string; image?: string }[]> = {
  'kinh-dien': [
    { slug: 'kinh-trung-bo', name: 'Kinh Trung Bộ', desc: 'Majjhima Nikāya — Trung Bộ Kinh: các bài kinh độ dài trung bình trong tạng Pāḷi.' },
    { slug: 'trung-a-ham', name: 'Trung A-hàm', desc: 'Madhyama Āgama (中阿含) — Trung A-hàm thuộc Hán tạng, tương đương Trung Bộ của tạng Pāḷi.' },
    { slug: 'tap-a-ham', name: 'Tạp A-hàm', desc: 'Saṃyukta Āgama (雜阿含) — Tạp A-hàm thuộc Hán tạng; một số kinh là bản tương đương Hán cho Kinh Trung Bộ.', image: '/images/posts/sa1077-hero-v1.webp' },
    { slug: 'truong-a-ham', name: 'Trường A-hàm', desc: 'Dīrgha Āgama (長阿含) — Trường A-hàm thuộc Hán tạng, 30 kinh dài do Phật-đà-da-xá và Trúc Phật Niệm dịch; tương đương Trường Bộ (Dīgha Nikāya) của tạng Pāḷi. Bản Việt HT. Thích Tuệ Sỹ.', image: '/images/posts/da2-1-hero-v1.webp' },
    { slug: 'tang-nhat-a-ham', name: 'Tăng Nhất A-hàm', desc: 'Ekottarika Āgama (增壹阿含) — Tăng Nhất A-hàm thuộc Hán tạng, các kinh xếp theo pháp số từ một đến mười một; tương đương Tăng Chi Bộ Pāḷi, nhiều kinh song tạng với Trung Bộ. Bản Việt Hòa thượng Thích Đức Thắng – HT. Thích Tuệ Sỹ.', image: '/images/posts/ea12-1-hero-v1.webp' },
    { slug: 'kinh-tuong-ung', name: 'Kinh Tương Ưng', desc: 'Saṃyutta Nikāya — Tương Ưng Bộ Kinh: các kinh ngắn xếp theo chủ đề trong tạng Pāḷi; đối chiếu Tạp A-hàm (雜阿含) Hán tạng.' },
    { slug: 'tieu-bo', name: 'Tiểu Bộ', desc: 'Khuddaka Nikāya — Tiểu Bộ Kinh trong tạng Pāḷi: Tiểu Tụng, Kinh Tập, Phật Tự Thuyết, Phật Thuyết Như Vậy, Thiên Cung Sự, Ngạ Quỷ Sự, Phật Sử, Hạnh Tạng, Trưởng Lão Tăng Kệ, Trưởng Lão Ni Kệ, Phân Tích Đạo, Milinda Vấn Đạo, Diễn Giải, Cẩm Nang Học Phật, Tam Tạng Chỉ Nam, Thánh Nhân Ký Sự, Bổn Sanh…; nguyên văn Pāḷi, bản Việt và đối chiếu Hán tạng khi có.', image: '/images/posts/khp1-hero-v1.webp' },
    { slug: 'kinh-phap-cu', name: 'Kinh Pháp Cú', desc: 'Dhammapada — Kinh Pháp Cú: 423 câu kệ thuộc Tiểu Bộ, tạng Pāḷi; đối chiếu Pháp Cú kinh (法句經) Hán tạng.' },
    { slug: 'kinh-dai-thua', name: 'Kinh Đại Thừa', desc: 'Mahāyāna — các kinh Đại Thừa trong Hán tạng: Bát-nhã Tâm Kinh, Kim Cang, Pháp Hoa…; nguyên văn Hán (CBETA), đối chiếu Phạn văn khi có nguồn, bản Việt và giải thích.' },
    { slug: 'kinh-truong-bo', name: 'Kinh Trường Bộ', desc: 'Dīgha Nikāya - Trường Bộ Kinh: 34 bài kinh dài trong tạng Pāḷi, bản Việt HT. Thích Minh Châu; đối chiếu Trường A-hàm (長阿含) Hán tạng.' },
    { slug: 'kinh-tang-chi', name: 'Kinh Tăng Chi', desc: 'Aṅguttara Nikāya - Tăng Chi Bộ Kinh: các kinh xếp theo pháp số từ một đến mười một trong tạng Pāḷi; đối chiếu Tăng Nhất A-hàm (增壹阿含).' },
    { slug: 'kinh-bach-du', name: 'Kinh Bách Dụ', desc: 'Bách Dụ Kinh (百喻經, T209): những truyện ngụ ngôn ngắn Tăng-già-tư-na soạn, Cầu-na-tì-địa dịch Hán; nguyên văn Hán (CBETA) đối chiếu bản Việt.' },
    { slug: 'luc-to-dan-kinh', name: 'Lục Tổ Đàn Kinh', desc: 'Lục Tổ Đại Sư Pháp Bảo Đàn Kinh (六祖大師法寶壇經, T2008): lời dạy của Lục Tổ Huệ Năng; nguyên văn Hán (CBETA) đối chiếu bản Việt.' },
    { slug: 'kinh-tu-thap-nhi-chuong', name: 'Kinh Tứ Thập Nhị Chương', desc: 'Kinh Bốn Mươi Hai Chương (四十二章經, T784): bộ kinh Hán dịch sớm nhất, tương truyền do Ca-diếp-ma-đằng và Trúc Pháp Lan dịch; nguyên văn Hán đối chiếu bản Việt.' },
  ],
  'kien-thuc-bo-tro': [
    { slug: 'lich-su-viet-nam', name: 'Lịch sử Việt Nam', desc: 'Lịch sử Việt Nam — bối cảnh dân tộc, văn hoá để hiểu sự du nhập và phát triển của Phật giáo.' },
    { slug: 'lich-su-phat-giao-the-gioi', name: 'Lịch sử Phật giáo thế giới', desc: 'Tiến trình Phật giáo trên thế giới: các bộ phái, sự truyền bá Nam truyền, Bắc truyền, Tạng truyền.' },
    { slug: 'lich-su-phat-giao-viet-nam', name: 'Lịch sử Phật giáo Việt Nam', desc: 'Phật giáo Việt Nam qua các thời kỳ: du nhập, các thiền phái, nhân vật và di sản.' },
    { slug: 'lich-su-phat-giao-an-do', name: 'Lịch sử Phật giáo Ấn Độ', desc: 'Phật giáo Ấn Độ: thời Đức Phật, các kỳ kết tập, bộ phái, Đại thừa và sự suy tàn.' },
    { slug: 'lich-su-phat-giao-trung-quoc', name: 'Lịch sử Phật giáo Trung Quốc', desc: 'Phật giáo Trung Quốc: truyền dịch kinh điển, các tông phái và ảnh hưởng đến Đông Á.' },
    { slug: 'khai-luan-phat-hoc', name: 'Khái luận Phật học', desc: 'Những khái niệm và giáo lý nền tảng của Phật học, trình bày có hệ thống.' },
    { slug: 'truong-phai-nghien-cuu-phat-hoc', name: 'Các trường phái nghiên cứu Phật học', desc: 'Lịch sử ngành Phật học hiện đại: các trường phái Anh-Đức, Pháp-Bỉ, Nga/Leningrad, Phật học Nhật Bản và những phát hiện mới về Pāli, khảo cổ, thủ bản Gandhāra, niên đại Đức Phật.' },
    { slug: 'tieng-han-co', name: 'Tiếng Hán cổ', desc: 'Tiếng Hán cổ (文言) để đọc kinh điển Hán tạng: chữ, ngữ pháp, thuật ngữ.' },
    { slug: 'tieng-pali', name: 'Tiếng Pāḷi', desc: 'Tiếng Pāḷi để đọc kinh điển Nam truyền: chữ viết, ngữ pháp, từ vựng.' },
    { slug: 'lich-su-ton-giao-the-gioi', name: 'Lịch sử Tôn giáo Thế giới', desc: 'Nghiên cứu về các tôn giáo trên thế giới' },
    { slug: 'tac-pham-tac-gia', name: 'Tác phẩm & tác giả', desc: 'Đọc trọn các tác phẩm Phật giáo Việt Nam theo tác giả: Lý Hoặc Luận (Mâu Tử), Cư Trần Lạc Đạo Phú và thơ Trần Nhân Tông, thơ Như Huyễn Thiền sư.' },
    { slug: 'truyen-ke-ke-tho', name: 'Truyện kể – Kệ – Thơ', desc: 'Truyện tích, ngụ ngôn, thiền thoại, kệ và thơ Phật giáo ngoài Kinh tạng, có nguồn gốc và đối chiếu lời Phật dạy.' },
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
  const e = slug.match(/^ea(\d+)-(\d+)-/); // Tăng Nhất A-hàm: EA<phẩm>.<kinh> -> ea12-1-…
  if (e) return parseInt(e[1], 10) * 100 + parseInt(e[2], 10);
  const m = slug.match(/(?:^|-)(?:mn|ma|dn|da|sn|sa|an|ea|dhp|snp|ud|iti|thag|thig)(\d+)/);
  return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
}
export function bySuttaOrder(a: { slug: string }, b: { slug: string }) {
  return suttaOrder(a.slug) - suttaOrder(b.slug) || natCmp(a.slug, b.slug);
}

const _nat = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
export const natCmp = (a: string, b: string) => _nat.compare(a, b);
