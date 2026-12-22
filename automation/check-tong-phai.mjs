// Kiem nhanh hang doi tong-phai: NFC, U+FFFD, link /blog/ ton tai (blog hoac queue tong-phai), order <-> pubDate.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'); const Q = path.join(ROOT, 'automation/queue/tong-phai');
const blog = new Set(); const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.mdx?$/.test(e.name)) blog.add(e.name.replace(/\.mdx?$/, '')); } };
walk(path.join(ROOT, 'src/content/blog'));
const qs = new Set(fs.readdirSync(Q).map(f => f.replace(/\.md$/, '')));
const start = Date.UTC(2026, 11, 23); let bad = 0; const rows = [];
for (const f of fs.readdirSync(Q)) {
  const s = fs.readFileSync(path.join(Q, f), 'utf8'); const err = [];
  if (s !== s.normalize('NFC')) err.push('NFC'); if (s.includes('\uFFFD')) err.push('FFFD');
  const order = +(s.match(/^order: (\d+)/m) || [])[1]; const pd = (s.match(/^pubDate: (\d{4}-\d\d-\d\d)/m) || [])[1];
  const exp = new Date(start + (order - 1) * 864e5).toISOString().slice(0, 10); if (pd !== exp) err.push(`pubDate ${pd}!=${exp}`);
  for (const m of s.matchAll(/\]\(\/blog\/([^/)]+)\/?\)/g)) if (!blog.has(m[1]) && !qs.has(m[1])) err.push('link ' + m[1]);
  const hero = (s.match(/^heroImage: "([^"]+)"/m) || [])[1]; if (!hero || !fs.existsSync(path.join(ROOT, 'public', hero))) err.push('hero ' + hero);
  for (const line of s.split('\n')) if (/^\s*- \{ q:/.test(line) && (line.match(/"/g) || []).length !== 4) err.push('faq quote');
  if (err.length) bad++; rows.push(`${String(order).padStart(2)} ${pd} ${f} ${err.join('; ') || 'OK'}`);
}
console.log(rows.sort().join('\n')); console.log(bad ? `FAIL ${bad}` : `PASS ${rows.length}`); process.exit(bad ? 1 : 0);
