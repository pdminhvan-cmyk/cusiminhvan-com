#!/usr/bin/env node
// write-article.mjs — job AI viết bài cho cusiminhvan.com (chạy trong GitHub Actions, workflow ai-article).
// Gemini viết nháp -> lint (kit corpus) -> Gemini sửa theo lint (1 lần) -> Claude soát + sửa -> lint lại
// -> ghi automation/queue/seo/<slug>.md + 1 dòng PLAN.csv. KHÔNG commit (workflow commit), KHÔNG deploy.
// Env: SLUG TOPIC KEYWORD NOTES JOB_ID GEMINI_API_KEY ANTHROPIC_API_KEY [GEMINI_MODEL CLAUDE_MODEL CORPUS_DIR OUT_DIR]
// Thoát: 0 = bài đã vào hàng đợi; 1 = lỗi/không đạt (xem OUT_DIR/*.md trong artifact).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const E = process.env;
const SLUG = (E.SLUG || '').trim();
const TOPIC = (E.TOPIC || '').trim();
const CORPUS = path.resolve(E.CORPUS_DIR || 'corpus');
const OUT = path.resolve(E.OUT_DIR || 'ai-out'); fs.mkdirSync(OUT, { recursive: true });
const GEMINI_MODEL = E.GEMINI_MODEL || 'gemini-pro-latest'; // alias Google tự trỏ bản Pro mới nhất
let CLAUDE_MODEL = E.CLAUDE_MODEL || ''; // rỗng = tự chọn Sonnet mới nhất qua /v1/models
const QFILE = path.join(ROOT, 'automation/queue/seo', SLUG + '.md');
const BLOG = path.join(ROOT, 'src/content/blog');
const log = (...a) => console.log('[ai]', ...a);
const summary = [];
const sum = (s) => { summary.push(s); if (E.GITHUB_STEP_SUMMARY) fs.appendFileSync(E.GITHUB_STEP_SUMMARY, s + '\n'); };
const die = (m) => { sum('❌ ' + m); fs.writeFileSync(path.join(OUT, 'RESULT.txt'), 'FAIL: ' + m); console.error(m); process.exit(1); };

if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(SLUG)) die('slug không hợp lệ');
if (!TOPIC) die('thiếu topic');
if (!E.GEMINI_API_KEY) die('thiếu secret GEMINI_API_KEY');
if (!E.ANTHROPIC_API_KEY) die('thiếu secret ANTHROPIC_API_KEY');
if (fs.existsSync(QFILE) || fs.existsSync(path.join(BLOG, SLUG + '.md'))) die('slug đã tồn tại');

const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
const CONV = read(path.join(CORPUS, 'CONVENTIONS.md'));
const SPEC = read(path.join(CORPUS, 'ARTICLE-SPEC.md'));
const SKILL = read(path.join(ROOT, 'admin/ai/STYLE.md'));
if (!CONV) die('không đọc được CONVENTIONS.md (corpus checkout lỗi / thiếu CORPUS_TOKEN?)');
const EXAMPLE = read(path.join(ROOT, 'automation/queue/seo/108-phien-nao.md')) || read(path.join(BLOG, fs.readdirSync(BLOG).find((f) => f.endsWith('.md'))));
const slugs = fs.readdirSync(BLOG).filter((f) => /\.mdx?$/.test(f)).map((f) => f.replace(/\.mdx?$/, ''));

// ---------- API ----------
let usage = { gIn: 0, gOut: 0, cIn: 0, cOut: 0 };
async function retry(fn, n = 3) { for (let i = 0; ; i++) { try { return await fn(); } catch (e) { if (i >= n - 1) throw e; log('retry', e.message); await new Promise((r) => setTimeout(r, 5000 * (i + 1))); } } }
// Key free tier không có quota model Pro (limit 0) -> tự lùi về Flash.
let gModel = GEMINI_MODEL; const G_FALLBACK = E.GEMINI_FALLBACK_MODEL || 'gemini-flash-latest';
async function gemini(system, user) {
  return retry(async () => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': E.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: 0.6, maxOutputTokens: 32768 } }),
    });
    const j = await r.json();
    if (!r.ok) {
      if ((r.status === 404 || (r.status === 429 && /limit: 0/.test(j.error?.message || ''))) && gModel !== G_FALLBACK) {
        log(`Gemini ${gModel} không dùng được (${r.status}) -> lùi về ${G_FALLBACK}`); sum(`- ⚠️ ${gModel} không có quota/không tồn tại → dùng ${G_FALLBACK}`); gModel = G_FALLBACK;
      }
      throw new Error(`Gemini ${r.status}: ${(j.error?.message || '').slice(0, 300)}`);
    }
    usage.gIn += j.usageMetadata?.promptTokenCount || 0; usage.gOut += (j.usageMetadata?.candidatesTokenCount || 0) + (j.usageMetadata?.thoughtsTokenCount || 0);
    const t = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!t) throw new Error('Gemini trả rỗng (' + (j.candidates?.[0]?.finishReason || '?') + ')');
    return t;
  });
}
async function pickClaude() {
  if (CLAUDE_MODEL) return CLAUDE_MODEL;
  const r = await fetch('https://api.anthropic.com/v1/models?limit=100', { headers: { 'x-api-key': E.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' } });
  const j = await r.json(); if (!r.ok) throw new Error('Claude models ' + r.status + ': ' + (j.error?.message || ''));
  const ms = (j.data || []).filter((m) => /sonnet/i.test(m.id)).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  CLAUDE_MODEL = ms[0]?.id || (j.data || [])[0]?.id; if (!CLAUDE_MODEL) throw new Error('Không tìm được model Claude');
  log('Claude model:', CLAUDE_MODEL); return CLAUDE_MODEL;
}
async function claude(system, user) {
  await pickClaude();
  return retry(async () => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': E.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: 32000, system, messages: [{ role: 'user', content: user }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`Claude ${r.status}: ${j.error?.message || ''}`);
    usage.cIn += j.usage?.input_tokens || 0; usage.cOut += j.usage?.output_tokens || 0;
    return (j.content || []).map((c) => c.text || '').join('');
  });
}

// ---------- chuẩn hoá bài ----------
function clean(md) {
  let t = String(md).trim().replace(/^```(?:markdown|md)?\s*\n/, '').replace(/\n```\s*$/, '');
  const i = t.indexOf('---'); if (i > 0) t = t.slice(i);
  const m = t.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error('Bài không có frontmatter hợp lệ');
  let fm = m[1].split(/\r?\n/).filter((l) => !/^(pubDate|heroImage|heroAlt|draft|index|subcategory):/.test(l)).join('\n');
  if (!/^category:/m.test(fm)) fm += '\ncategory: "kien-thuc-bo-tro"';
  fm += '\npubDate: 2099-01-01T06:00:00+07:00\ndraft: false';
  return `---\n${fm.trim()}\n---\n\n${m[2].trim()}\n`;
}
const field = (md, k) => { const m = md.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')); if (!m) return ''; try { return JSON.parse(m[1]); } catch { return m[1].replace(/^["']|["']$/g, ''); } };

function lint(md, tag) {
  fs.mkdirSync(path.dirname(QFILE), { recursive: true });
  fs.writeFileSync(QFILE, md);
  const tool = path.join(CORPUS, 'kit/tools/lint-article.mjs');
  const r = spawnSync(process.execPath, [tool, 'auto', QFILE, '--corpus', CORPUS, '--site', ROOT, '--no-net', '--strict'], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(path.join(OUT, `lint-${tag}.log`), out);
  log(`lint ${tag}: exit ${r.status}`); log(out.split('\n').slice(0, 30).join('\n'));
  return { ok: r.status === 0, out };
}

// ---------- 1. Gemini viết ----------
const SYS_W = `Bạn là người viết của cusiminhvan.com (Phật học, tiếng Việt chuẩn, văn phong cư sĩ, chính xác, không bịa trích dẫn).
TUÂN THỦ TUYỆT ĐỐI quy ước dưới đây. Trả về DUY NHẤT nội dung file Markdown hoàn chỉnh (frontmatter YAML + thân bài), không giải thích, không bọc \`\`\`.
Frontmatter bắt buộc: title, seoTitle, description (150-160 ký tự), category ("kien-thuc-bo-tro" trừ khi là bài kinh), tags (mảng), faq (3-5 mục dạng - { q: "...", a: "..." }). KHÔNG ghi pubDate, heroImage, heroAlt, draft, index, subcategory (hệ thống tự xử lý). Đây là bài SEO hỏi-đáp phổ thông (giống bài mẫu), KHÔNG phải bài kinh/khái luận.
Link nội bộ chỉ được dùng dạng /blog/<slug>/ với slug CÓ trong danh sách cho trước. Không nêu tên website khác. Không gọi trống tên các bậc tôn đức (dùng tôn xưng).
${SKILL ? '\n=== PHONG CÁCH ===\n' + SKILL : ''}
=== CONVENTIONS.md ===
${CONV}
=== ARTICLE-SPEC.md (tham khảo) ===
${SPEC.slice(0, 30000)}`;
const USER_W = `Viết bài mới.
Slug: ${SLUG}
Chủ đề/tiêu đề mong muốn: ${TOPIC}
Từ khoá chính: ${E.KEYWORD || '(tự chọn từ chủ đề)'}
Ghi chú của chủ site: ${E.NOTES || '(không)'}

=== BÀI MẪU (đúng khuôn, chỉ học cấu trúc/giọng, KHÔNG chép nội dung) ===
${EXAMPLE}

=== SLUG ĐANG CÓ TRÊN SITE (để chọn 3-8 link nội bộ phù hợp) ===
${slugs.join(' ')}`;

let md;
try { md = clean(await gemini(SYS_W, USER_W)); } catch (e) { die('Gemini viết lỗi: ' + e.message); }
fs.writeFileSync(path.join(OUT, '1-gemini.md'), md);
let L = lint(md, '1-gemini');
if (!L.ok) {
  try { md = clean(await gemini(SYS_W, `Bài dưới đây bị linter báo lỗi. Sửa HẾT lỗi FAIL (và WARN nếu hợp lý), giữ nguyên ý. Trả về toàn bộ file đã sửa.\n\n=== LINT ===\n${L.out.slice(0, 12000)}\n\n=== BÀI ===\n${md}`)); }
  catch (e) { die('Gemini sửa lỗi: ' + e.message); }
  fs.writeFileSync(path.join(OUT, '2-gemini-fix.md'), md);
  L = lint(md, '2-gemini-fix');
}

// ---------- 2. Claude soát ----------
const SYS_R = `Bạn là biên tập viên soát bài cho cusiminhvan.com (thay cho phiên soát Opus cũ). Soát nghiêm theo CONVENTIONS: chính xác giáo lý, KHÔNG bịa trích dẫn/kinh/số liệu (câu trích không chắc -> bỏ hoặc diễn ý, không ghi nguồn giả), tôn xưng, không nêu website khác, tiếng Việt chuẩn, SEO (title/description/faq), link nội bộ chỉ tới slug có thật.
Định dạng trả lời BẮT BUỘC:
<loi>bảng lỗi ngắn: mức | mô tả | đã sửa?</loi>
<diem>điểm/10 trước sửa</diem>
<bai>TOÀN BỘ file Markdown sau khi bạn sửa (frontmatter + thân). Nếu không cần sửa, chép lại nguyên văn.</bai>
<ketluan>ĐẠT</ketluan> hoặc <ketluan>CHƯA ĐẠT — lý do</ketluan>  (ĐẠT = bài SAU KHI SỬA đủ chuẩn đăng)
=== CONVENTIONS.md ===
${CONV}`;
let rv;
try { rv = await claude(SYS_R, `Slug: ${SLUG}\nChủ đề: ${TOPIC}\n${L.ok ? 'Linter: PASS' : '=== LINT còn lỗi (hãy sửa) ===\n' + L.out.slice(0, 8000)}\n\n=== SLUG CÓ THẬT ===\n${slugs.join(' ')}\n\n=== BÀI ===\n${md}`); }
catch (e) { die('Claude soát lỗi: ' + e.message); }
fs.writeFileSync(path.join(OUT, '3-claude-review.txt'), rv);
const tag = (k) => (rv.match(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)) || [])[1]?.trim() || '';
const verdict = tag('ketluan'); const fixed = tag('bai');
sum(`### Job ${E.JOB_ID || ''} — ${SLUG}\n- Gemini: ${gModel} · Claude: ${CLAUDE_MODEL}\n- Điểm Claude (trước sửa): ${tag('diem') || '?'}\n- Kết luận: ${verdict || '(không có)'}\n\n<details><summary>Lỗi Claude ghi nhận</summary>\n\n${tag('loi')}\n</details>`);
if (fixed) { try { md = clean(fixed); } catch (e) { die('Bản sửa của Claude hỏng frontmatter: ' + e.message); } }
fs.writeFileSync(path.join(OUT, '4-final.md'), md);
L = lint(md, '3-final');
const cost = usage.gIn / 1e6 * 1.25 + usage.gOut / 1e6 * 10 + usage.cIn / 1e6 * 3 + usage.cOut / 1e6 * 15;
sum(`- Token: Gemini in ${usage.gIn} / out ${usage.gOut}; Claude in ${usage.cIn} / out ${usage.cOut} — ước tính ~$${cost.toFixed(3)} (giả định ~Gemini Pro $1.25/$10, Sonnet $3/$15 mỗi 1M token — kiểm bảng giá hiện hành)`);

if (!/^ĐẠT/.test(verdict)) { fs.rmSync(QFILE, { force: true }); die('Claude: ' + (verdict || 'không có kết luận') + ' — bài KHÔNG vào hàng đợi (xem artifact).'); }
if (!L.ok) { fs.rmSync(QFILE, { force: true }); die('Lint cuối vẫn FAIL — bài KHÔNG vào hàng đợi (xem artifact lint-3-final.log).'); }

// ---------- 3. PLAN.csv ----------
const planP = path.join(ROOT, 'automation/queue/PLAN.csv');
const plan = read(planP);
const nextOrder = plan.split('\n').slice(1).reduce((m, l) => Math.max(m, Number((l.match(/^"?(\d+)/) || [])[1]) || 0), 0) + 1;
const cell = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
fs.writeFileSync(planP, plan.replace(/\s*$/, '\n') + [nextOrder, SLUG, field(md, 'title'), E.KEYWORD || '', E.SCORE || '60.0', 'ai'].map(cell).join(',') + '\n');
fs.writeFileSync(path.join(OUT, 'RESULT.txt'), `OK ${SLUG}\n${field(md, 'title')}`);
sum(`✅ Đã vào hàng đợi: automation/queue/seo/${SLUG}.md (PLAN order ${nextOrder})`);
