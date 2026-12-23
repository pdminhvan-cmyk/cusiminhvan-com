#!/usr/bin/env node
// daily.mjs — lich dang hang ngay cusiminhvan.com (thay cron/queue cu tren VPS). KHONG goi AI, KHONG can secret.
// Chay trong GitHub Actions (.github/workflows/daily-publish.yml) hoac tren may:
//   node automation/daily.mjs                       -> AP DUNG cho hom nay (sua file trong src/content/blog)
//   node automation/daily.mjs --dry-run --days 7    -> chi IN ke hoach 7 ngay toi, khong sua gi
//   them: --today YYYY-MM-DD  --seo N (mac dinh 2)  --kho N (mac dinh 20)  --no-live-check
// Bien moi truong (tuy chon, dat o GitHub > Settings > Variables): CUSI_SEO_PER_DAY, CUSI_KHO_PER_DAY, CUSI_PAUSE=1 (tam dung)
//
// LUAT (giu nguyen lich cu cua repo cusiminhvan-queue):
//  1) Bai SEO: automation/queue/seo/<slug>.md, thu tu theo PLAN.csv (score cao truoc, roi order).
//     Bai theo mua (seasonal.csv) CHI dang trong cua so [publish_after, publish_before], trong cua so thi uu tien truoc.
//     Moi ngay dang N bai (mac dinh 2). Khi dang: copy vao src/content/blog, pubDate = gio dang (+07:00), bo index:false.
//  2) Khi HET bai SEO thuong (chi con bai theo mua chua toi cua so hoac het han): moi ngay mo index cho 20 bai kho
//     (index:false -> xoa dong index), theo thu tu KHO_ORDER duoi day; trong 1 nhom: slug tu nhien (mn1, mn2 ... mn152).
//     pubDate tuong lai (vd Tieu Bo hen 2027-2029) -> dat = hom nay khi mo index (tranh datePublished tuong lai).
//  3) Chot an toan: repo phai co du bai dang live (sitemap + search-index.json); thieu -> exit 6, khong lam gi.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const Q = path.join(ROOT, 'automation', 'queue');
const BLOG = path.join(ROOT, 'src', 'content', 'blog');
const SITE = 'https://cusiminhvan.com';
const argv = process.argv.slice(2);
const arg = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DRY = argv.includes('--dry-run');
const DAYS = Number(arg('--days', '1'));
const SEO_N = Number(arg('--seo', process.env.CUSI_SEO_PER_DAY || '2'));
const KHO_N = Number(arg('--kho', process.env.CUSI_KHO_PER_DAY || '20'));
const vnDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
const TODAY = arg('--today') || vnDate();
const SUMMARY = process.env.GITHUB_STEP_SUMMARY;
const out = [];
const log = (s) => { console.log(s); out.push(s); };

// Thu tu mo index kho: kinh nen tang Nikaya co hub truoc -> sach nhap mon -> A-ham -> Dai thua -> Tieu Bo (dang hen lich) cuoi.
export const KHO_ORDER = [
  'kinh-trung-bo', 'kinh-truong-bo', 'kinh-tuong-ung', 'kinh-tang-chi', 'kinh-phap-cu',
  'kinh-tu-thap-nhi-chuong', 'luc-to-dan-kinh', 'kinh-bach-du', 'khai-luan-phat-hoc',
  'lich-su-phat-giao-viet-nam', 'tac-pham-tac-gia', 'lich-su-phat-giao-an-do', 'truong-phai-nghien-cuu-phat-hoc',
  'trung-a-ham', 'truong-a-ham', 'tap-a-ham', 'tang-nhat-a-ham', 'kinh-dai-thua', 'tieu-bo',
];

if (process.env.CUSI_PAUSE === '1' && !DRY) { console.log('CUSI_PAUSE=1 -> tam dung, khong lam gi.'); process.exit(0); }

function parseCsv(txt) {
  const rows = []; let row = [], f = '', q = false;
  txt = txt.replace(/^\uFEFF/, '');
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...rest] = rows.filter(r => r.length > 1);
  return rest.map(r => Object.fromEntries(h.map((k, i) => [k.trim(), (r[i] ?? '').trim()])));
}
const readFm = (file) => {
  const t = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(t); const fm = m ? m[1] : '';
  const g = (k) => { const x = new RegExp('^' + k + ':\\s*(.*)$', 'm').exec(fm); return x ? x[1].trim().replace(/^["']|["']$/g, '') : null; };
  return { text: t, fm, g };
};
const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

// ---- trang thai hien tai
const inSite = new Set(fs.readdirSync(BLOG).filter(f => /\.mdx?$/.test(f)).map(f => f.replace(/\.mdx?$/, '')));
const plan = parseCsv(fs.readFileSync(path.join(Q, 'PLAN.csv'), 'utf8'));
const seas = new Map(parseCsv(fs.readFileSync(path.join(Q, 'seasonal.csv'), 'utf8')).map(r => [r.slug, r]));
let pending = plan.filter(r => !inSite.has(r.slug) && fs.existsSync(path.join(Q, 'seo', r.slug + '.md')));
// Hang doi 2 (doc lap): luong "Tong phai va cac vi sang lap" - automation/queue/tong-phai/<slug>.md, 1 bai/ngay theo 'order', tu ngay 'start' trong frontmatter queue.
const TP_DIR = path.join(Q, 'tong-phai');
const TP_N = Number(process.env.CUSI_TP_PER_DAY || '1');
let tpPend = fs.existsSync(TP_DIR) ? fs.readdirSync(TP_DIR).filter(f => f.endsWith('.md')).map(f => { const { g } = readFm(path.join(TP_DIR, f)); return { slug: f.replace(/\.md$/, ''), order: Number(g('order') || 999), start: g('tpStart') || '0000' }; }).filter(r => !inSite.has(r.slug)).sort((a, b) => a.order - b.order) : [];
const kho = [];
for (const f of fs.readdirSync(BLOG)) {
  if (!/\.mdx?$/.test(f)) continue;
  const { g } = readFm(path.join(BLOG, f));
  if (g('index') === 'false' && g('draft') !== 'true') kho.push({ slug: f.replace(/\.mdx?$/, ''), file: f, sub: g('subcategory') || '', pub: g('pubDate') || '' });
}
const rank = (s) => { const i = KHO_ORDER.indexOf(s); return i < 0 ? KHO_ORDER.length : i; };
kho.sort((a, b) => rank(a.sub) - rank(b.sub) || natural(a.slug, b.slug));

function pickSeo(day, pend) {
  const inWin = (s) => { const w = seas.get(s); return !!w && day >= w.publish_after && day <= w.publish_before; };
  const ready = pend.filter(r => !seas.has(r.slug) || inWin(r.slug))
    .sort((a, b) => (inWin(b.slug) - inWin(a.slug))
      || (inWin(a.slug) && inWin(b.slug) ? seas.get(a.slug).publish_before.localeCompare(seas.get(b.slug).publish_before) : 0)
      || (Number(b.score) - Number(a.score)) || (Number(a.order) - Number(b.order)));
  return ready.slice(0, SEO_N).map(r => r.slug);
}
// "het bai SEO" = khong con bai thuong (khong theo mua) cho dang
const seoExhausted = (pend) => !pend.some(r => !seas.has(r.slug));

// ---- mo phong N ngay (dry-run) hoac ap dung hom nay
let khoPos = 0;
const plans = [];
for (let d = 0; d < DAYS; d++) {
  const day = addDays(TODAY, d);
  const seo = pickSeo(day, pending);
  pending = pending.filter(r => !seo.includes(r.slug));
  const flip = seoExhausted(pending) ? kho.slice(khoPos, khoPos + KHO_N) : [];
  khoPos += flip.length;
  const tp = tpPend.filter(r => day >= r.start).slice(0, TP_N).map(r => r.slug);
  tpPend = tpPend.filter(r => !tp.includes(r.slug));
  plans.push({ day, seo, flip, tp });
}
// thong ke dai han
{
  let p2 = pending.slice(), day = addDays(TODAY, DAYS), lastSeo = null, exhaustDay = seoExhausted(p2) ? addDays(TODAY, DAYS - 1) : null;
  for (let i = 0; i < 3000 && p2.length; i++) {
    const s = pickSeo(day, p2); if (s.length) lastSeo = day; p2 = p2.filter(r => !s.includes(r.slug));
    if (!exhaustDay && seoExhausted(p2)) exhaustDay = day;
    day = addDays(day, 1);
  }
  const khoLeft = kho.length - khoPos;
  const startKho = exhaustDay ? addDays(exhaustDay, 1) : null;
  const khoDone = startKho ? addDays(startKho, Math.ceil(khoLeft / KHO_N) - 1) : null;
  log(`Hom nay (gio VN) ${TODAY}. Bai SEO cho: ${plan.filter(r => !inSite.has(r.slug)).length} (theo mua: ${[...seas.keys()].filter(s => !inSite.has(s)).length}); da dang: ${plan.filter(r => inSite.has(r.slug)).length}. Kho index:false: ${kho.length}.`);
  log(`Du kien: het bai SEO thuong ${exhaustDay || '?'}; bai theo mua cuoi ${lastSeo || '-'}; mo index kho tu ${startKho || '?'} den ${khoDone || '?'} (${KHO_N}/ngay).`);
}
for (const p of plans) log(`${p.day}: SEO [${p.seo.join(', ') || '-'}] | TONG-PHAI [${p.tp.join(', ') || '-'}]` + (p.flip.length ? ` | mo index ${p.flip.length}: ${p.flip.map(k => k.slug).join(', ')}` : ''));

if (DRY) { if (SUMMARY) fs.appendFileSync(SUMMARY, '```\n' + out.join('\n') + '\n```\n'); process.exit(0); }

// ---- chot an toan: repo phai chua moi bai dang live
if (!argv.includes('--no-live-check')) {
  const live = new Set();
  try {
    const sm = await (await fetch(SITE + '/sitemap.xml', { cache: 'no-store' })).text();
    for (const m of sm.matchAll(/<loc>https:\/\/cusiminhvan\.com\/blog\/([^<\/]+)\/?<\/loc>/g)) live.add(m[1]);
    const idx = await (await fetch(SITE + '/search-index.json', { cache: 'no-store' })).json();
    for (const it of idx) { const m = /^\/blog\/([^\/]+)\/?$/.exec(it.u || ''); if (m) live.add(m[1]); }
  } catch (e) { console.error('LOI doc live: ' + e.message); process.exit(6); }
  const missing = [...live].filter(s => !inSite.has(s));
  if (live.size < 100 || missing.length) { console.error(`DUNG: live ${live.size} bai, repo thieu ${missing.length} (${missing.slice(0, 5).join(', ')}). Push bai len GitHub truoc.`); process.exit(6); }
}

// ---- ap dung hom nay
const t0 = plans[0];
const now = new Date(Date.now() + 7 * 3600e3); const p2 = (n) => String(n).padStart(2, '0');
const pubDate = `${now.getUTCFullYear()}-${p2(now.getUTCMonth() + 1)}-${p2(now.getUTCDate())}T${p2(now.getUTCHours())}:${p2(now.getUTCMinutes())}:00+07:00`;
// Bai dang phai co heroImage + file anh ton tai (tao bang: node tools/gen-hero.mjs truoc khi dua vao queue).
const heroCheck = (s, t) => { const m = /^heroImage:\s*"?([^"\n]+)"?/m.exec(t.split(/\n---/)[0]); if (!m || !fs.existsSync(path.join(ROOT, 'public', m[1].replace(/^\//, '')))) console.log(`::warning::${s}: thieu heroImage/anh hero - chay node tools/gen-hero.mjs`); };
for (const s of [...t0.seo.map(x => ['seo', x]), ...t0.tp.map(x => ['tp', x])]) heroCheck(s[1], fs.readFileSync(s[0] === 'seo' ? path.join(Q, 'seo', s[1] + '.md') : path.join(TP_DIR, s[1] + '.md'), 'utf8').replace(/\r\n/g, '\n'));
for (const s of t0.seo) {
  let t = fs.readFileSync(path.join(Q, 'seo', s + '.md'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!/^pubDate:/m.test(t)) { console.error(`${s}: thieu pubDate`); process.exit(1); }
  t = t.replace(/^pubDate:.*$/m, `pubDate: ${pubDate}`).replace(/^index:\s*false\s*\n/m, '').replace(/^draft:\s*true\s*$/m, 'draft: false');
  fs.writeFileSync(path.join(BLOG, s + '.md'), t);
}
for (const s of t0.tp) {
  let t = fs.readFileSync(path.join(TP_DIR, s + '.md'), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  t = t.replace(/^pubDate:.*$/m, `pubDate: ${pubDate}`).replace(/^index:\s*false\s*\n/m, '').replace(/^tpStart:.*\n/m, '').replace(/^draft:\s*true\s*$/m, 'draft: false');
  fs.writeFileSync(path.join(BLOG, s + '.md'), t);
}
for (const k of t0.flip) {
  const f = path.join(BLOG, k.file);
  const raw = fs.readFileSync(f, 'utf8'); const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : '';
  let t = raw.replace(/^\uFEFF/, '');
  t = t.replace(/^(---\r?\n[\s\S]*?)^index:\s*false\s*\r?\n/m, '$1');
  if (k.pub && new Date(k.pub) > new Date()) t = t.replace(/^pubDate:.*$/m, `pubDate: ${pubDate}`);
  fs.writeFileSync(f, bom + t);
}
t0.seo = [...t0.seo, ...t0.tp];
const changed = [...t0.seo.map(s => `src/content/blog/${s}.md`), ...t0.flip.map(k => `src/content/blog/${k.file}`)];
fs.writeFileSync(path.join(ROOT, 'automation', 'last-run.json'), JSON.stringify({ day: t0.day, seo: t0.seo, flip: t0.flip.map(k => k.slug), urls: [...t0.seo, ...t0.flip.map(k => k.slug)].map(s => `${SITE}/blog/${s}/`) }, null, 1));
log(`AP DUNG: ${changed.length} file thay doi.`);
if (SUMMARY) fs.appendFileSync(SUMMARY, '```\n' + out.join('\n') + '\n```\n');
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed.length}\nmsg=content: daily ${t0.day} seo ${t0.seo.length} kho ${t0.flip.length}\n`);
