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
