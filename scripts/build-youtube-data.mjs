// Sinh src/data/youtube.json từ dữ liệu thô YouTube API (playlists.json do script fetch tạo ra).
// Dùng: node scripts/build-youtube-data.mjs <đường-dẫn-playlists.json>
// Không chứa API key. Script fetch nằm ngoài repo (workspace-main/projects/cusiminhvan-youtube/f.js).
import fs from 'node:fs';

const src = process.argv[2];
if (!src) { console.error('Usage: node scripts/build-youtube-data.mjs <playlists.json>'); process.exit(1); }
const raw = JSON.parse(fs.readFileSync(src, 'utf8'));

// Nhóm + thứ tự playlist (id YouTube). Playlist không có ở đây sẽ bị bỏ (Vlog, Minh Tuệ, Pháp Hòa rỗng…).
const GROUPS = [
  { id: 'nikaya', name: 'Nikāya / A-hàm', desc: 'Kinh tạng Pāḷi và A-hàm Hán tạng.', playlists: [
    'PLcx-Ax_VPTu8', 'PLa8ARXpwhhVs', 'PLHx0Ow9UZZ9s', 'PLPRgg7fpucqU'] },
  { id: 'dai-thua', name: 'Kinh Đại Thừa', desc: 'Kim Cang, Pháp Hoa, Hoa Nghiêm, Duy Ma, Viên Giác, Bát Nhã, Ưu Bà Tắc Giới.', playlists: [
    'PLKLxi3_lGQCoAV8k5ZUldaaxmTokXqw9d', 'PLXS6uWLs6cp0', 'PLVhmIhMhFdyE', 'PLGnuMbXx7pNg', 'PLKLxi3_lGQCriOwKbzJnSGCVZm-Mduei4', 'thien-tai-tim-dao',
    'PLKLxi3_lGQCqLPqtZNaoariDIOxhVlcPs', 'PLKLxi3_lGQCqKftxB9V85YV1tDUdmNMhX', 'PLKLxi3_lGQCoF_ucvFw5owJj2EsUYXJRM', 'PLKLxi3_lGQCqigAvDUyKp5a3JYAeAfuFD', 'PLcjPWy2eR7bs'] },
  { id: 'luan-luat-thien', name: 'Luận – Luật – Thiền', desc: 'Thành Duy Thức, Khởi Tín, Trung Quán, Dị Bộ Tông Luân, Nhập Bồ Tát Hạnh, Thanh Tịnh Đạo, Vi Diệu Pháp, Luật học, Thiền, Chứng Đạo Ca, Văn học Hán tạng.', playlists: [
    'PLZPjv4ct5Axo', 'PLSV-ePLnNRVI', 'PLAI1e4yXkgyg', 'PLalWhzWpZLwE', 'PLF5U6BOiDsPU', 'PLU4RQ4lVug4A', 'PLa08-AJZuFyc', 'PLSn5_ONmCN5E', 'PLKLxi3_lGQCpPs_QXvgCATAZ2LyoQRZAj',
    'PLGCaIPZZ5P_w', 'PLffQPRaaiY3c', 'PLXyoYd_VALhA', 'PLRasy97H2yMY'] },
  { id: 'lich-su-triet-hoc', name: 'Lịch sử – Triết học', desc: 'Các lớp học lịch sử Phật giáo, triết học, đạo đức, logic, tâm lý học.', playlists: [
    'PLIg4xWxnBQDg', 'PLGoM5Glqf7Vw', 'PLBA1CD_Rq4A4', 'PLbh5niB-3N1g', 'PLJOARnfGddaE', 'PLYQ7WyWgPjUY', 'PLJlZsOaL6zrs', 'PLbhAO6G6yxPM',
    'PLAmi2ShTndPg', 'PLYqrDw9AdsCU', 'PLQ9M71ziCZZ4', 'PLNCsyI_frD9U', 'PLURvo7WI1Th8', 'PLUYubKECiAcY', 'PLL_gbwMC-zw0'] },
  { id: 'co-ngu', name: 'Cổ ngữ', desc: 'Học tiếng Pāḷi, Phạn, Hán cổ và tiếng Anh Phật pháp.', playlists: [
    'PLWxIEcZ_ANjk', 'PLMAbFEoEuMEs', 'PLDh3QDSfNPmw', 'PLY8dIViD8ReI'] },
  { id: 'truyen-ke', name: 'Truyện kể', desc: 'Tiền thân Jātaka, chuyện nhân quả, kể chuyện Đức Phật, lời vàng Phật dạy.', playlists: [
    'PLKLxi3_lGQCpngFHAb69_8oIRTL6krEvq', 'PLKLxi3_lGQCrkAG7XE88bNpknD1wHw6rM', 'PLKLxi3_lGQCqkOaGC_W_DFBMI9edXIYUQ',
    'PLKLxi3_lGQCo-2J_faaYnvz6CMC6gxYqg', 'PLKLxi3_lGQCqVHf_meajYYtz_x_ao1tLh'] },
  { id: 'phap-am', name: 'Pháp âm', desc: 'Pháp âm chư tôn đức, học Phật qua âm nhạc.', playlists: [
    'PLddgCkz1C7gk', 'PLSsBh0h5UDaA', 'PLKLxi3_lGQCrcaZtOKsjeCwKE2p1fTnDc', 'PLKLxi3_lGQCp0FnP5sXmviMRWhZMKH3Ha', 'PLKLxi3_lGQCpfc8vuyPHeH4TWfoXOff1P'] },
];

// Gắn playlist vào trang series: key = đường dẫn trang (series/hub) hoặc "post:<regex slug>".
const EMBEDS = {
  '/blog/kinh-dai-thua/kim-cang/': ['PLKLxi3_lGQCoAV8k5ZUldaaxmTokXqw9d', 'PLXS6uWLs6cp0', 'PLVhmIhMhFdyE'],
  '/blog/kinh-dai-thua/vien-giac/': ['PLKLxi3_lGQCqKftxB9V85YV1tDUdmNMhX', 'PLKLxi3_lGQCoF_ucvFw5owJj2EsUYXJRM'],
  '/blog/kinh-dai-thua/duy-ma-cat/': ['PLKLxi3_lGQCqLPqtZNaoariDIOxhVlcPs'],
  '/blog/kinh-dai-thua/hoa-nghiem/': ['thien-tai-tim-dao', 'PLKLxi3_lGQCriOwKbzJnSGCVZm-Mduei4'],
  '/blog/kinh-dai-thua/phap-hoa/': ['PLGnuMbXx7pNg'],
  '/blog/kinh-dai-thua/duy-thuc/': ['PLZPjv4ct5Axo'],
  'kinh-trung-bo': ['PLa8ARXpwhhVs'],
  'kinh-truong-bo': ['PLcx-Ax_VPTu8'],
  'truong-a-ham': ['PLPRgg7fpucqU'],
  'kinh-phap-cu': ['PLKLxi3_lGQCpfc8vuyPHeH4TWfoXOff1P'],
  'tieu-bo': ['PLHx0Ow9UZZ9s', 'PLKLxi3_lGQCpngFHAb69_8oIRTL6krEvq'],
  'lich-su-phat-giao-trung-quoc': ['PLIg4xWxnBQDg'],
  'lich-su-phat-giao-viet-nam': ['PLGoM5Glqf7Vw', 'PLBA1CD_Rq4A4'],
  'lich-su-phat-giao-an-do': ['PLJlZsOaL6zrs', 'PLYQ7WyWgPjUY'],
  'tieng-han-co': ['PLDh3QDSfNPmw'],
  'tieng-pali': ['PLWxIEcZ_ANjk'],
  'post:^ja\\d+-bon-sanh-': ['PLKLxi3_lGQCpngFHAb69_8oIRTL6krEvq'],
  'post:^dai-thua-khoi-tin-luan-': ['PLSV-ePLnNRVI'],
  'post:^bo-tat-gioi-': ['PLKLxi3_lGQCqigAvDUyKp5a3JYAeAfuFD'],
  'post:^(abhidhamma|vi-dieu-phap|thanh-tinh-dao)': ['PLa08-AJZuFyc'],
};

const NICE_TITLE = {
  PLXS6uWLs6cp0: 'Kinh Kim Cang – Khóa VI (ĐĐ. TS. Thích Trí Minh)',
  PLVhmIhMhFdyE: 'Kinh Kim Cang (lớp học)',
  PLKLxi3_lGQCpngFHAb69_8oIRTL6krEvq: 'Tiền thân Jātaka – Kinh Bổn Sanh',
};

const bad = (v) => !v.published || /^(private|deleted) video$/i.test(v.title);
const clean = (vs) => vs.filter((v) => !bad(v)).map((v) => ({ id: v.id, title: v.title.trim(), published: v.published }));

const pls = new Map();
for (const p of raw.playlists) {
  const videos = clean(p.videos);
  if (!videos.length) continue;
  pls.set(p.id, { id: p.id, title: NICE_TITLE[p.id] || p.title.trim(), description: (p.description || '').trim().slice(0, 300),
    thumbnail: `https://i.ytimg.com/vi/${videos[0].id}/hqdefault.jpg`, count: videos.length,
    url: `https://www.youtube.com/playlist?list=${p.id}`, videos });
}
// Playlist ảo: Thiện Tài Tìm Đạo (các tập chưa nằm trong playlist nào trên kênh)
const kyNo = (t) => { const m = t.match(/Kỳ\s*(\d+)/); return m ? +m[1] : 1; };
const tt = clean(raw.notInPlaylist.filter((v) => /Thiện Tài/i.test(v.title))).sort((a, b) => kyNo(a.title) - kyNo(b.title));
if (tt.length) pls.set('thien-tai-tim-dao', { id: 'thien-tai-tim-dao', virtual: true, title: 'Thiện Tài Tìm Đạo (Kinh Hoa Nghiêm – Nhập Pháp Giới)',
  description: 'Hành trình cầu đạo của đồng tử Thiện Tài qua các thiện tri thức, theo phẩm Nhập Pháp Giới kinh Hoa Nghiêm.',
  thumbnail: `https://i.ytimg.com/vi/${tt[0].id}/hqdefault.jpg`, count: tt.length,
  url: `https://www.youtube.com/watch?v=${tt[0].id}`, videos: tt });

const groups = GROUPS.map((g) => ({ id: g.id, name: g.name, desc: g.desc, playlists: g.playlists.filter((id) => {
  if (!pls.has(id)) console.warn('skip (missing/empty):', id); return pls.has(id); }) })).filter((g) => g.playlists.length);
const used = new Set(groups.flatMap((g) => g.playlists));
for (const id of pls.keys()) if (!used.has(id)) { pls.delete(id); }
for (const k of Object.keys(EMBEDS)) EMBEDS[k] = EMBEDS[k].filter((id) => pls.has(id));

const out = { channel: { id: raw.channelId, handle: '@cusiminhvan', url: 'https://www.youtube.com/@cusiminhvan' },
  fetched: raw.fetched, groups, embeds: EMBEDS, playlists: Object.fromEntries(pls) };
fs.writeFileSync(new URL('../src/data/youtube.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('groups', groups.length, 'playlists', pls.size, 'videos', [...pls.values()].reduce((s, p) => s + p.count, 0));
