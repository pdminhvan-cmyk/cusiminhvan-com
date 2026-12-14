#!/usr/bin/env node
// "Mở index dần": chọn tối đa openIndex.perWeek bài đang index:false, ưu tiên allowlist rồi bài có FAQ /
// phần giải thích / đối chiếu, đủ dài; xoá dòng `index: false` (→ mặc định true, vào sitemap).
// Dùng: node publish/open-index.mjs [--n 5] [--dry]
import fs from 'node:fs'; import path from 'node:path';
const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url), 'utf8')).openIndex;
const args = process.argv.slice(2); const dry = args.includes('--dry');
const ni = args.indexOf('--n'); const n = ni >= 0 ? +args[ni + 1] : cfg.perWeek;
const dir = 'src/content/blog';
const cands = [];
for (const f of fs.readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
  const s = fs.readFileSync(path.join(dir, f), 'utf8');
  const fm = (s.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || '';
  if (!/^index:\s*false\s*$/m.test(fm)) continue;
  const body = s.slice(fm.length + 8); const low = body.toLowerCase();
  const words = body.split(/\s+/).length; const slug = f.replace(/\.mdx?$/, '');
  let score = 0;
  if (cfg.allowlist.includes(slug)) score += 1000;
  if (/^faq:\s*\n\s*-/m.test(fm)) score += 30;
  if (/^#{2,3} .*(giải thích|ý nghĩa|bình giảng)/im.test(body)) score += 20;
  if (/^#{2,3} .*(đối chiếu|so sánh|tương đương)/im.test(body)) score += 20;
  score += Math.min(words / 200, 20);
  if (words < cfg.minWords && score < 1000) continue;
  cands.push({ f, slug, score, words });
}
cands.sort((a, b) => b.score - a.score);
for (const c of cands.slice(0, n)) {
  if (!dry) { const p = path.join(dir, c.f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/^index:\s*false\s*\r?\n/m, '')); }
  console.log(dry ? 'DRY' : 'OPEN', c.slug, Math.round(c.score), c.words + 'w');
}
console.log(`open-index: ${Math.min(n, cands.length)}/${cands.length} ứng viên`);
