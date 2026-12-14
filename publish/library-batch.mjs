#!/usr/bin/env node
// Luồng (b): đăng kho kinh/luận/tác phẩm theo đợt lớn với index:false.
// Dùng: node publish/library-batch.mjs <thư-mục-hàng-đợi> [--n 80] [--dry]
// Lấy N file .md/.mdx đầu (theo tên) trong hàng đợi, ép frontmatter `index: false`, chuyển vào src/content/blog/.
import fs from 'node:fs'; import path from 'node:path';
const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url), 'utf8'));
const args = process.argv.slice(2); const dry = args.includes('--dry');
const q = args.find((a) => !a.startsWith('--')); if (!q) { console.error('thiếu thư mục hàng đợi'); process.exit(2); }
const ni = args.indexOf('--n'); const n = ni >= 0 ? +args[ni + 1] : cfg.library.perDay;
const dest = path.resolve('src/content/blog');
const files = fs.readdirSync(q).filter((f) => /\.mdx?$/.test(f)).sort().slice(0, n);
let done = 0;
for (const f of files) {
  if (fs.existsSync(path.join(dest, f))) { console.log('SKIP (đã có)', f); continue; }
  let s = fs.readFileSync(path.join(q, f), 'utf8');
  const m = s.match(/^---\r?\n([\s\S]*?)\r?\n---/); if (!m) { console.log('SKIP (no frontmatter)', f); continue; }
  let fm = m[1].replace(/^index:.*$/m, '').replace(/\n{2,}/g, '\n') + '\nindex: false';
  s = s.replace(m[0], `---\n${fm.trim()}\n---`);
  if (!dry) { fs.writeFileSync(path.join(dest, f), s); fs.unlinkSync(path.join(q, f)); }
  done++; console.log(dry ? 'DRY' : 'ADD', f);
}
console.log(`library-batch: ${done}/${files.length} bài (index:false)`);
