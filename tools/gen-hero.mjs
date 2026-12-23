// Tạo hero 1200x675 (HTML -> Chrome headless -> webp) cho MỌI bài chưa có heroImage
// trong src/content/blog và automation/queue/**. Chỉ thêm 2 dòng frontmatter heroImage/heroAlt, KHÔNG đụng nội dung.
// Biểu tượng vector trung tính (sen, pháp luân, lá bồ-đề, đèn, chuỗi hạt, tháp) — không vẽ hình Phật/người.
// Dùng: node tools/gen-hero.mjs [--dry] [--limit N]   (CHROME=<đường dẫn chrome> nếu khác mặc định)
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFile } from 'child_process';
import { promisify } from 'util';
const run = promisify(execFile);
const sharp = (await import('sharp')).default;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const CHROME = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const DRY = process.argv.includes('--dry');
const LIMIT = +(process.argv[process.argv.indexOf('--limit') + 1] || 0) || Infinity;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-'));
const OUT = path.join(ROOT, 'public/images/posts');

const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : /\.mdx?$/.test(e.name) ? [path.join(d, e.name)] : []) : [];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const fmOf = t => (t.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/) || [])[1];
const field = (fm, k) => { const m = fm.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')); if (!m) return ''; let v = m[1].trim(); if (/^["']/.test(v)) { try { v = JSON.parse(v.replace(/^'(.*)'$/, '"$1"')); } catch { v = v.slice(1, -1); } } return v; };
const tagsOf = fm => { const m = fm.match(/^tags:\s*\[(.*)\]/m); return m ? [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]) : []; };

// ---- biểu tượng ----
const G = '#f3d9a4';
const M = {
  lotus: () => { let s = ''; for (let i = -3; i <= 3; i++) s += `<ellipse cx="0" cy="-60" rx="26" ry="70" transform="rotate(${i * 24})" fill="${G}" opacity="${0.35 + 0.1 * (3 - Math.abs(i))}"/>`; return s + `<path d="M-120 40 Q0 90 120 40" stroke="${G}" stroke-width="6" fill="none"/><path d="M-90 70 Q0 105 90 70" stroke="${G}" stroke-width="4" fill="none" opacity=".6"/>`; },
  wheel: () => `<circle r="130" fill="none" stroke="${G}" stroke-width="10"/>` + [...Array(8)].map((_, i) => `<line x1="0" y1="0" x2="0" y2="-120" stroke="${G}" stroke-width="6" transform="rotate(${i * 45})"/>`).join('') + `<circle r="28" fill="${G}"/>`,
  leaf: () => `<path d="M0 -140 C70 -110 110 -40 90 30 C75 80 30 110 0 140 C-30 110 -75 80 -90 30 C-110 -40 -70 -110 0 -140Z" fill="none" stroke="${G}" stroke-width="8"/><path d="M0 -125 L0 160" stroke="${G}" stroke-width="5"/>` + [-90, -55, -20, 15, 50].map(y => `<path d="M0 ${y} Q40 ${y - 20} 70 ${y - 10}M0 ${y} Q-40 ${y - 20} -70 ${y - 10}" stroke="${G}" stroke-width="3" fill="none" opacity=".8"/>`).join(''),
  lamp: () => `<path d="M-110 60 Q0 130 110 60 Q60 20 0 20 Q-60 20 -110 60Z" fill="${G}" opacity=".85"/><path d="M0 10 C-30 -30 -10 -80 0 -130 C10 -80 30 -30 0 10Z" fill="#ffe7b0"/><circle cy="-50" r="110" fill="${G}" opacity=".10"/><circle cy="-50" r="70" fill="${G}" opacity=".12"/>`,
  mala: () => [...Array(27)].map((_, i) => { const a = i / 27 * Math.PI * 2; return `<circle cx="${(Math.sin(a) * 120).toFixed(1)}" cy="${(-Math.cos(a) * 120).toFixed(1)}" r="11" fill="${G}" opacity=".9"/>`; }).join('') + `<circle cy="120" r="18" fill="${G}"/><path d="M0 138 L-12 175 L12 175Z" fill="${G}"/>`,
  stupa: () => `<path d="M-130 120 H130 M-100 120 V95 H100 V120" stroke="${G}" stroke-width="7" fill="none"/><path d="M-85 95 A85 85 0 0 1 85 95Z" fill="none" stroke="${G}" stroke-width="7"/><rect x="-28" y="-20" width="56" height="26" fill="none" stroke="${G}" stroke-width="6"/>` + [0, 1, 2, 3, 4].map(i => `<line x1="${-22 + i * 3}" x2="${22 - i * 3}" y1="${-30 - i * 16}" y2="${-30 - i * 16}" stroke="${G}" stroke-width="6"/>`).join('') + `<line x1="0" x2="0" y1="-20" y2="-120" stroke="${G}" stroke-width="5"/><circle cy="-130" r="10" fill="${G}"/>`,
  moon: () => `<circle r="115" fill="${G}" opacity=".9"/><circle cx="0" cy="0" r="150" fill="none" stroke="${G}" stroke-width="2" opacity=".4"/><path d="M-160 150 Q-60 100 0 140 Q70 180 160 130" stroke="${G}" stroke-width="5" fill="none" opacity=".7"/>`,
};
const PAL = { lotus: ['#3b2234', '#7a3f5a', '#c98a6a'], wheel: ['#2b2346', '#4b3b6b', '#8a6a4a'], leaf: ['#1f3b2f', '#3f6b4c', '#9a9a5a'], lamp: ['#2e1c12', '#6b3a1e', '#b8742e'], mala: ['#2a2418', '#5a4630', '#9a7a4a'], stupa: ['#1e2a3b', '#3c5470', '#8a8a6a'], moon: ['#141c33', '#2c3a66', '#6a6a9a'] };
const RULES = [
  [/chết|mất|tang|cầu siêu|vãng sanh|vu lan|hiếu|cha mẹ|49 ngày|trung ấm|tái sinh|luân hồi|cõi/i, 'lamp'],
  [/niệm phật|a di đà|tịnh độ|chú|tụng|kinh|sám|lạy|lễ|cúng|chùa|tháp|xá lợi/i, 'stupa'],
  [/thiền|tĩnh|chánh niệm|hơi thở|định|tâm|phiền não|tham|sân|si|vô thường|vô ngã|khổ/i, 'moon'],
  [/bồ đề|bồ-đề|giác ngộ|thành đạo|đức phật|thích ca|lịch sử|tổ|thiền sư|bồ tát/i, 'leaf'],
  [/pháp|giáo lý|tứ đế|bát chánh|nhân duyên|duyên khởi|nghiệp|giới|luật|tam bảo|quy y/i, 'wheel'],
  [/chuỗi|108|đếm|số|hạt/i, 'mala'],
];
const pick = s => (RULES.find(([r]) => r.test(s)) || [0, 'lotus'])[1];

async function shot(name, html, out) {
  const hf = path.join(TMP, name + '.html'), png = path.join(TMP, name + '.png');
  fs.writeFileSync(hf, html, 'utf8');
  await run(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,675', '--screenshot=' + png, 'file:///' + hf.replace(/\\/g, '/')]);
  await sharp(png).resize(1200, 675).webp({ quality: 84 }).toFile(out);
}
function html(title, kicker, foot, motif) {
  const [a, b, c] = PAL[motif]; const fz = title.length > 90 ? 44 : title.length > 60 ? 50 : 58;
  return `<!doctype html><meta charset="utf-8"><style>*{margin:0;padding:0}
body{width:1200px;height:675px;overflow:hidden;background:linear-gradient(135deg,${a},${b} 58%,${c});font-family:"Times New Roman","Liberation Serif","Noto Serif","Cambria",serif;position:relative}
.t{position:absolute;left:80px;top:100px;width:720px;color:#fbf4e4}.k{font-size:28px;color:${G};letter-spacing:1px;text-transform:uppercase}
.h{font-size:${fz}px;line-height:1.2;margin-top:24px}.f{position:absolute;left:80px;bottom:56px;font-size:26px;color:#e8e0c8}
svg{position:absolute;left:830px;top:160px}</style><body>
<div class="t"><div class="k">${esc(kicker)}</div><div class="h">${esc(title)}</div></div>
<svg width="320" height="340" viewBox="-160 -170 320 340">${M[motif]()}</svg>
<div class="f">${esc(foot)}</div></body>`;
}

const files = [...walk(path.join(ROOT, 'src/content/blog')), ...walk(path.join(ROOT, 'automation/queue'))];
const todo = [];
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8'); const fm = fmOf(t);
  if (!fm || /^heroImage:/m.test(fm)) continue;
  todo.push({ f, t, fm });
}
console.log('posts without hero:', todo.length);
if (DRY) process.exit(0);
let done = 0; const jobs = todo.slice(0, LIMIT);
async function one({ f, t, fm }) {
  const slug = field(fm, 'slug') || path.basename(f).replace(/\.mdx?$/, '');
  const title = field(fm, 'title'); const tags = tagsOf(fm);
  const motif = pick(`${title} ${tags.join(' ')}`);
  const kicker = field(fm, 'work') || tags[0] || 'Phật pháp';
  let v = 1; while (fs.existsSync(path.join(OUT, `${slug}-hero-v${v}.webp`))) v++;
  const name = `${slug}-hero-v${v}.webp`;
  await shot(slug, html(title, kicker, 'Cư sĩ Minh Vân · cusiminhvan.com', motif), path.join(OUT, name));
  const alt = `${title} - ảnh minh hoạ`.replace(/"/g, "'");
  const add = `heroImage: "/images/posts/${name}"\nheroAlt: ${JSON.stringify(alt)}\n`;
  const nt = t.replace(/^(\uFEFF?---\r?\n[\s\S]*?\r?\n)(---)/, (_, a, b) => a + (a.includes('\r\n') ? add.replace(/\n/g, '\r\n') : add) + b);
  fs.writeFileSync(f, nt, 'utf8');
  if (++done % 25 === 0) console.log(done);
}
const N = +(process.env.HERO_CONC || 6); let i = 0;
await Promise.all([...Array(N)].map(async () => { while (i < jobs.length) await one(jobs[i++]); }));
console.log('done', done);
fs.rmSync(TMP, { recursive: true, force: true });
