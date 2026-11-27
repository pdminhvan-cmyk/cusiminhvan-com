export const TYPES = [
  { key: 'thuat-ngu', label: 'Thuật ngữ', icon: '📖' },
  { key: 'dia-danh', label: 'Địa danh', icon: '🗺️' },
  { key: 'nhan-vat', label: 'Nhân vật', icon: '👤' },
  { key: 'thoi-diem', label: 'Thời điểm', icon: '🕰️' },
  { key: 'tac-pham', label: 'Tác phẩm', icon: '📚' },
  { key: 'tac-gia', label: 'Tác giả', icon: '✍️' },
  { key: 'giang-su', label: 'Giảng sư', icon: '🧑‍🏫' },
];
// Nhóm lọc tĩnh: /tra-cuu/nhom/<slug>/
export const GROUPS = [
  { slug: 'thuat-ngu', label: 'Giáo lý', icon: '📖', types: ['thuat-ngu'], desc: 'Thuật ngữ giáo lý Phật học' },
  { slug: 'nhan-vat', label: 'Nhân vật', icon: '👤', types: ['nhan-vat', 'giang-su'], desc: 'Nhân vật, giảng sư trong kinh điển và lịch sử' },
  { slug: 'dia-danh', label: 'Địa danh', icon: '🗺️', types: ['dia-danh'], desc: 'Địa danh trong kinh điển và lịch sử Phật giáo' },
  { slug: 'tac-pham', label: 'Tác phẩm & tác giả', icon: '📚', types: ['tac-pham', 'tac-gia'], desc: 'Tác phẩm, tác giả Phật học' },
  { slug: 'thoi-diem', label: 'Thời điểm', icon: '🕰️', types: ['thoi-diem'], desc: 'Mốc thời điểm lịch sử' },
];

// Nhóm con của Giáo lý: /tra-cuu/giao-ly/<slug>/ (trường group trong frontmatter)
export const TERM_GROUPS = [
  { slug: 'nen-tang', label: 'Nền tảng', desc: 'Tứ Đế, Duyên khởi, Tam tướng, Niết-bàn' },
  { slug: 'than-tam', label: 'Thân tâm', desc: 'Uẩn, xứ, giới, thọ, tưởng' },
  { slug: 'phien-nao', label: 'Phiền não & tà kiến', desc: 'Lậu hoặc, kiết sử, triền cái, chấp thủ, tà kiến' },
  { slug: 'nghiep-coi', label: 'Nghiệp & cõi tái sinh', desc: 'Nghiệp, nghiệp đạo, các cõi tái sinh' },
  { slug: 'tu-tap', label: 'Tu tập giới – định – tuệ', desc: 'Bát Chánh Đạo, niệm xứ, thiền, phạm trú' },
  { slug: 'qua-vi', label: 'Quả vị & bậc thánh', desc: 'Bốn quả thánh, phàm phu, Như Lai lực' },
  { slug: 'tang-doan', label: 'Tăng đoàn & xã hội', desc: 'Tam bảo, Tăng-già, hòa hợp, giai cấp' },
  { slug: 'dai-thua', label: 'Đại Thừa', desc: 'Thuật ngữ Đại Thừa: Bồ-tát, Bát-nhã' },
];
