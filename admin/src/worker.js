// cusi-admin (Cloudflare Worker) — quản trị cusiminhvan.com 100% online.
// Bảo vệ: Cloudflare Access (Gmail OTP) + Worker tự kiểm JWT Access + kiểm Origin cho POST.
// Ghi: GitHub API (commit vào main / automation/queue) -> Actions `deploy` tự build. KHÔNG wrangler cho site.
import { verifyAccess } from './access.js';
import { gh, Conflict } from './github.js';
import {
  BLOG_DIR, QUEUE_SEO, QUEUE_TP, PLAN_CSV, SITE_FILES, isSlug, isWritablePath, splitFm, fmField, setFmField,
  checkPubDate, validateText, publishTransform, parseCsv, csvCell,
} from './guards.js';

const AI_WORKFLOW = 'ai-article.yml';
const MAX_BATCH = 12;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function page(title, body, email = '') {
  return new Response(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · cusi-admin</title><style>
:root{--b:#7a3f1e;--bg:#faf7f2;--c:#222;--m:#777}*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--c)}
header{position:sticky;top:0;background:var(--b);color:#fff;padding:8px 12px;display:flex;gap:10px;overflow-x:auto;white-space:nowrap;z-index:2}
header a{color:#fff;text-decoration:none;font-size:15px}main{padding:12px;max-width:900px;margin:auto}
.card{background:#fff;border-radius:10px;padding:10px 12px;margin:8px 0;box-shadow:0 1px 3px #0001}
input,select,textarea,button{font:inherit;width:100%;padding:10px;border:1px solid #ccc;border-radius:8px;margin:4px 0}
textarea{min-height:60vh;font:14px/1.45 ui-monospace,Menlo,monospace}button{background:var(--b);color:#fff;border:0;font-weight:600}
.row{display:flex;gap:8px;align-items:center}.row>*{flex:1}small,.m{color:var(--m)}.err{background:#fde8e8;border-left:4px solid #c00}
.ok{background:#e8f7ea;border-left:4px solid #2a7}a{color:var(--b)}label{display:block;margin-top:6px;font-weight:600}
.li{display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #eee}.li input{width:auto}
code{background:#f1ebe3;padding:1px 4px;border-radius:4px;font-size:13px}</style></head><body>
<header><b>Cư sĩ admin</b><a href="/">Trang chủ</a><a href="/posts">Bài</a><a href="/queue">Hàng đợi</a><a href="/new">+Bài</a><a href="/ai">AI viết</a><a href="/jobs">Job</a><a href="/terms">Thuật ngữ</a><a href="/site">Giao diện</a></header>
<main>${body}<p class="m"><small>${esc(email)}</small></p></main></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin' } });
}
const msg = (kind, html) => `<div class="card ${kind}">${html}</div>`;
const redirect = (to) => new Response(null, { status: 303, headers: { location: to } });

function commitNote(c) {
  return msg('ok', `Đã commit <a href="${esc(c.url)}">${esc(c.oid.slice(0, 7))}</a>. Nếu file thuộc <code>src/</code>, workflow <b>deploy</b> sẽ build và đưa lên site trong vài phút (xem tab Actions).`);
}
function conflictNote(e) {
  return msg('err', `<b>${esc(e.message)}</b><br>${(e.conflicts || []).map((c) => `<code>${esc(c.path)}</code>: bạn mở ${esc((c.expected || 'chưa có').slice(0, 7))}, GitHub hiện ${esc((c.actual || 'không có').slice(0, 7))}`).join('<br>')}`);
}

export default {
  async fetch(request, env, ctx) {
    try { return await handle(request, env); }
    catch (e) {
      if (e instanceof Conflict) return page('Xung đột', conflictNote(e) + '<p><a href="javascript:history.back()">← Quay lại</a> (sao chép nội dung bạn đã sửa trước khi tải lại)</p>');
      return page('Lỗi', msg('err', esc(e.message || String(e))));
    }
  },
};

async function handle(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/healthz') return new Response('ok');
  const auth = await verifyAccess(request, env);
  if (!auth.ok) return new Response('403 — ' + auth.why, { status: 403 });
  if (request.method === 'POST') {
    const origin = request.headers.get('Origin');
    if (!origin || new URL(origin).host !== url.host) return new Response('403 — Origin không hợp lệ', { status: 403 });
  }
  const G = gh(env);
  const P = (t, b) => page(t, b, auth.email);
  const r = `${request.method} ${url.pathname}`;

  if (r === 'GET /') {
    return P('Trang chủ', `<div class="card"><b>cusiminhvan.com — quản trị</b><p class="m">Mọi thay đổi là commit lên GitHub <code>${esc(G.owner)}/${esc(G.repo)}</code>. Sửa trong <code>src/</code> → Actions <b>deploy</b> tự đưa lên site. Bài mới / AI → <code>automation/queue</code>, <b>daily-publish</b> đăng lúc 23:00 UTC (06:00 VN).</p></div>
<div class="card"><a href="/posts">📝 Sửa bài</a> · <a href="/queue">📦 Hàng đợi & xuất bản lô</a> · <a href="/new">➕ Bài mới vào hàng đợi</a> · <a href="/ai">🤖 AI viết bài</a> · <a href="/jobs">⏱ Trạng thái job</a> · <a href="/terms">📚 Thuật ngữ</a> · <a href="/site">🧭 Menu / chân trang / danh mục</a></div>
<div class="card"><a href="https://github.com/${esc(G.owner)}/${esc(G.repo)}/actions">GitHub Actions</a> · <a href="https://cusiminhvan.com">Xem site</a></div>`);
  }

  if (r === 'GET /posts' || r === 'GET /terms') {
    const terms = url.pathname === '/terms';
    const dir = terms ? 'src/content/reference' : BLOG_DIR;
    const q = (url.searchParams.get('q') || '').toLowerCase().trim();
    const all = (await G.listDir(dir)).filter((f) => /\.mdx?$/.test(f.name));
    const hit = all.filter((f) => !q || f.name.toLowerCase().includes(q)).slice(0, 200);
    return P(terms ? 'Thuật ngữ' : 'Bài', `<form><input name="q" value="${esc(q)}" placeholder="Lọc theo slug (${all.length} file)" autofocus></form>
<div class="card">${hit.map((f) => `<div class="li"><a href="/edit?path=${encodeURIComponent(dir + '/' + f.name)}">${esc(f.name.replace(/\.mdx?$/, ''))}</a>${terms ? '' : ` <a href="/hero?path=${encodeURIComponent(dir + '/' + f.name)}" style="flex:0">🖼</a>`}</div>`).join('') || '<p class="m">Không có.</p>'}</div>${hit.length === 200 ? '<p class="m">Chỉ hiện 200 đầu — gõ thêm để lọc.</p>' : ''}`);
  }

  if (r === 'GET /site') {
    return P('Giao diện', `<div class="card">${Object.entries(SITE_FILES).map(([k, f]) => `<div class="li"><a href="/edit?path=${encodeURIComponent(f.path)}">${esc(f.ten)}</a><small><code>${esc(f.path)}</code></small></div>`).join('')}</div>
<p class="m">Đổi slug danh mục: nhớ sửa cả enum trong <code>src/content/config.ts</code> cho khớp, nếu không build sẽ lỗi (deploy không chạy, site cũ vẫn sống).</p>`);
  }

  if (r === 'GET /edit') {
    const path = url.searchParams.get('path') || '';
    if (!isWritablePath(path)) return P('Lỗi', msg('err', 'Đường dẫn không được phép.'));
    const f = await G.readFile(path);
    if (!f) return P('Lỗi', msg('err', 'Không thấy file ' + esc(path)));
    if (f.binary) return P('Lỗi', msg('err', 'File nhị phân / quá lớn để sửa ở đây.'));
    const slug = path.split('/').pop().replace(/\.\w+$/, '');
    const live = path.startsWith(BLOG_DIR) ? `<a href="https://cusiminhvan.com/blog/${esc(slug)}/">xem trên site</a> · ` : '';
    return P('Sửa ' + slug, `<div class="card"><b>${esc(path)}</b><br><small>${live}SHA ${esc(f.sha.slice(0, 7))} · <a href="https://github.com/${G.owner}/${G.repo}/commits/${G.branch}/${esc(path)}">lịch sử</a></small></div>
<form method="post" action="/save"><input type="hidden" name="path" value="${esc(path)}"><input type="hidden" name="sha" value="${esc(f.sha)}">
<textarea name="text" spellcheck="false">${esc(f.text)}</textarea>
<input name="note" placeholder="Ghi chú commit (tuỳ chọn)"><button>Lưu → commit</button></form>
<p class="m">pubDate tương lai bị chặn với bài trong <code>src/content/blog</code> (đặt lịch thì dùng hàng đợi). Nếu ai khác vừa sửa file này, lưu sẽ báo xung đột thay vì ghi đè.</p>`);
  }

  if (r === 'POST /save') {
    const fd = await request.formData();
    const path = String(fd.get('path') || ''), sha = String(fd.get('sha') || ''), note = String(fd.get('note') || '').trim();
    const text = String(fd.get('text') || '').replace(/\r\n/g, '\n');
    if (!isWritablePath(path)) return P('Lỗi', msg('err', 'Đường dẫn không được phép.'));
    if (!sha) return P('Lỗi', msg('err', 'Thiếu SHA gốc.'));
    const bad = validateText(path, text);
    if (bad) return P('Lỗi', msg('err', esc(bad)) + backForm(path, sha, text));
    const old = await G.readFile(path);
    if (!old || old.sha !== sha) throw new Conflict([{ path, expected: sha, actual: old?.sha ?? null }]);
    const pd = checkPubDate(path, text, old.text);
    if (pd) return P('Bị chặn', msg('err', esc(pd)) + backForm(path, sha, text));
    if (old.text === text) return P('Không đổi', msg('ok', 'Nội dung không đổi — không commit.'));
    const c = await G.commit([{ path, text, expectedSha: sha }], `admin: sửa ${path}${note ? ' — ' + note : ''} (${auth.email})`);
    return P('Đã lưu', commitNote(c) + `<p><a href="/edit?path=${encodeURIComponent(path)}">Mở lại</a></p>`);
  }

  if (r === 'GET /queue') {
    const [seo, tp, plan] = await Promise.all([G.listDir(QUEUE_SEO), G.listDir(QUEUE_TP), G.readFile(PLAN_CSV)]);
    const order = new Map(parseCsv(plan?.text || '').map((x) => [x.slug, x]));
    const seoS = seo.filter((f) => f.name.endsWith('.md')).map((f) => ({ ...f, slug: f.name.slice(0, -3), p: order.get(f.name.slice(0, -3)) }))
      .sort((a, b) => (Number(b.p?.score || 0) - Number(a.p?.score || 0)) || (Number(a.p?.order || 9e9) - Number(b.p?.order || 9e9)));
    const item = (dir, f) => `<div class="li"><input type="checkbox" name="f" value="${esc(dir + '/' + f.name + '|' + f.sha)}"><a href="/edit?path=${encodeURIComponent(dir + '/' + f.name)}">${esc(f.name.slice(0, -3))}</a><small>${f.p ? 'score ' + esc(f.p.score) : (dir === QUEUE_SEO ? '<b>chưa có trong PLAN</b>' : '')}</small></div>`;
    return P('Hàng đợi', `<form method="post" action="/publish"><div class="card"><b>SEO (${seoS.length})</b> — thứ tự daily-publish (score cao trước)${seoS.map((f) => item(QUEUE_SEO, f)).join('')}</div>
<div class="card"><b>Tổng phái (${tp.length})</b>${tp.filter((f) => f.name.endsWith('.md')).map((f) => item(QUEUE_TP, f)).join('')}</div>
<button>Xuất bản ngay các bài đã chọn (tối đa ${MAX_BATCH})</button></form>
<p class="m">Xuất bản ngay = chuyển sang <code>src/content/blog</code>, pubDate = bây giờ (giờ VN), bỏ <code>index: false</code> — 1 commit → deploy. Không chọn gì thì để daily-publish tự đăng 23:00 UTC.</p>`);
  }

  if (r === 'POST /publish') {
    const fd = await request.formData();
    const picks = fd.getAll('f').map(String).slice(0, MAX_BATCH + 1);
    if (!picks.length) return P('Lỗi', msg('err', 'Chưa chọn bài.'));
    if (picks.length > MAX_BATCH) return P('Lỗi', msg('err', `Tối đa ${MAX_BATCH} bài/lần.`));
    const changes = [], names = [];
    for (const p of picks) {
      const [src, sha] = p.split('|');
      if (!/^automation\/queue\/(seo|tong-phai)\/[a-z0-9-]+\.md$/.test(src) || !sha) return P('Lỗi', msg('err', 'Mục không hợp lệ: ' + esc(src)));
      const f = await G.readFile(src);
      if (!f || f.sha !== sha) throw new Conflict([{ path: src, expected: sha, actual: f?.sha ?? null }]);
      const name = src.split('/').pop();
      const dst = `${BLOG_DIR}/${name}`;
      changes.push({ path: dst, text: publishTransform(f.text), expectedSha: null }); // bài đích chưa được tồn tại
      changes.push({ path: src, delete: true, expectedSha: sha });
      names.push(name.slice(0, -3));
    }
    const c = await G.commit(changes, `admin: xuất bản lô ${names.length} bài: ${names.join(', ')} (${auth.email})`);
    return P('Đã xuất bản', commitNote(c) + `<div class="card">${names.map((n) => `<div><a href="https://cusiminhvan.com/blog/${esc(n)}/">${esc(n)}</a></div>`).join('')}</div>`);
  }

  if (r === 'GET /new') {
    return P('Bài mới', `<form method="post" action="/new"><div class="card">
<label>Slug</label><input name="slug" pattern="[a-z0-9][a-z0-9-]*" required placeholder="niem-phat-la-gi">
<label>Tiêu đề</label><input name="title" required><label>Mô tả</label><input name="description">
<label>Danh mục</label><select name="category"><option>kien-thuc-bo-tro</option><option>kinh-dien</option><option>video-chia-se</option></select>
<label>Score (ưu tiên trong PLAN.csv)</label><input name="score" type="number" value="50">
<label>Nội dung (Markdown)</label><textarea name="body" style="min-height:40vh"></textarea>
<button>Đưa vào hàng đợi</button></div></form><p class="m">Bài mới luôn vào <code>automation/queue/seo</code> + 1 dòng <code>PLAN.csv</code> (không đăng thẳng, không deploy). Ảnh hero: dùng 🖼 sau khi tạo hoặc để AI workflow tạo.</p>`);
  }

  if (r === 'POST /new') {
    const fd = await request.formData();
    const slug = String(fd.get('slug') || '').trim(), title = String(fd.get('title') || '').trim();
    if (!isSlug(slug) || !title) return P('Lỗi', msg('err', 'Slug (a-z0-9-) và tiêu đề là bắt buộc.'));
    const exists = await G.shasAt([`${BLOG_DIR}/${slug}.md`, `${QUEUE_SEO}/${slug}.md`], G.branch);
    if (Object.values(exists).some(Boolean)) return P('Lỗi', msg('err', 'Slug đã tồn tại (blog hoặc hàng đợi).'));
    const cat = ['kien-thuc-bo-tro', 'kinh-dien', 'video-chia-se'].includes(fd.get('category')) ? fd.get('category') : 'kien-thuc-bo-tro';
    const text = `---\ntitle: ${JSON.stringify(title)}\nseoTitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(String(fd.get('description') || '').trim())}\npubDate: 2099-01-01T06:00:00+07:00\ncategory: "${cat}"\ntags: []\ndraft: false\n---\n\n${String(fd.get('body') || '').replace(/\r\n/g, '\n')}\n`;
    const plan = await G.readFile(PLAN_CSV);
    const rows = parseCsv(plan.text); const nextOrder = rows.reduce((m, x) => Math.max(m, Number(x.order) || 0), 0) + 1;
    const score = Math.max(0, Math.min(100, Number(fd.get('score')) || 50)).toFixed(1);
    const line = [nextOrder, slug, title, '', score, 'admin'].map(csvCell).join(',');
    const planText = plan.text.replace(/\s*$/, '\n') + line + '\n';
    const c = await G.commit([{ path: `${QUEUE_SEO}/${slug}.md`, text, expectedSha: null }, { path: PLAN_CSV, text: planText, expectedSha: plan.sha }], `admin: thêm bài hàng đợi ${slug} (${auth.email})`);
    return P('Đã thêm', commitNote(c) + `<p><a href="/edit?path=${encodeURIComponent(QUEUE_SEO + '/' + slug + '.md')}">Sửa tiếp</a> · <a href="/hero?path=${encodeURIComponent(QUEUE_SEO + '/' + slug + '.md')}">Ảnh hero</a></p>`);
  }

  if (r === 'GET /hero') {
    const path = url.searchParams.get('path') || '';
    if (!isWritablePath(path) || !/\.mdx?$/.test(path)) return P('Lỗi', msg('err', 'Đường dẫn không hợp lệ.'));
    const f = await G.readFile(path); if (!f) return P('Lỗi', msg('err', 'Không thấy bài.'));
    const p = splitFm(f.text); const cur = p ? fmField(p.fm, 'heroImage') : '';
    return P('Đổi ảnh hero', `<div class="card"><b>${esc(path)}</b><br>${cur ? `<img src="https://cusiminhvan.com${esc(cur)}" style="width:100%;border-radius:8px" alt="">` : '<span class="m">Chưa có hero</span>'}</div>
<div class="card"><input type="file" id="f" accept="image/*"><canvas id="c" width="1200" height="675" style="width:100%;display:none"></canvas>
<form method="post" action="/hero" id="frm"><input type="hidden" name="path" value="${esc(path)}"><input type="hidden" name="sha" value="${esc(f.sha)}"><input type="hidden" name="img" id="img"><input type="hidden" name="ext" id="ext">
<input name="alt" value="${esc(p ? fmField(p.fm, 'heroAlt') || '' : '')}" placeholder="heroAlt"><button id="b" disabled>Lưu ảnh (1200×675)</button></form></div>
<script>
const f=document.getElementById('f'),c=document.getElementById('c'),b=document.getElementById('b');
f.onchange=async()=>{const bm=await createImageBitmap(f.files[0]);const W=1200,H=675,s=Math.max(W/bm.width,H/bm.height),w=bm.width*s,h=bm.height*s;
const x=c.getContext('2d');x.drawImage(bm,(W-w)/2,(H-h)/2,w,h);c.style.display='block';
let blob=await new Promise(r=>c.toBlob(r,'image/webp',0.82));let ext='webp';if(!blob||blob.type!=='image/webp'){blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.85));ext='jpg';}
const rd=new FileReader();rd.onload=()=>{document.getElementById('img').value=rd.result.split(',')[1];document.getElementById('ext').value=ext;b.disabled=false;b.textContent='Lưu ảnh ('+ext+', '+Math.round(blob.size/1024)+' KB)'};rd.readAsDataURL(blob)};
</script>`);
  }

  if (r === 'POST /hero') {
    const fd = await request.formData();
    const path = String(fd.get('path') || ''), sha = String(fd.get('sha') || ''), img = String(fd.get('img') || ''), ext = fd.get('ext') === 'jpg' ? 'jpg' : 'webp';
    const alt = String(fd.get('alt') || '').trim();
    if (!isWritablePath(path) || !/\.mdx?$/.test(path) || !sha || !img) return P('Lỗi', msg('err', 'Thiếu dữ liệu.'));
    if (img.length > 4_000_000) return P('Lỗi', msg('err', 'Ảnh quá lớn (>3 MB sau nén).'));
    const f = await G.readFile(path);
    if (!f || f.sha !== sha) throw new Conflict([{ path, expected: sha, actual: f?.sha ?? null }]);
    const slug = path.split('/').pop().replace(/\.mdx?$/, '');
    const imgPath = `public/images/posts/${slug}-hero-v${Date.now().toString(36)}.${ext}`;
    let text = setFmField(f.text, 'heroImage', JSON.stringify(imgPath.replace(/^public/, '')));
    if (alt) text = setFmField(text, 'heroAlt', JSON.stringify(alt));
    const c = await G.commit([{ path: imgPath, base64: img, expectedSha: null }, { path, text, expectedSha: sha }], `admin: đổi hero ${slug} (${auth.email})`);
    return P('Đã đổi hero', commitNote(c));
  }

  if (r === 'GET /ai') {
    return P('AI viết bài', `<form method="post" action="/ai"><div class="card">
<label>Chủ đề / tiêu đề mong muốn</label><input name="topic" required placeholder="Niệm Phật là gì? Ý nghĩa và cách niệm">
<label>Slug</label><input name="slug" pattern="[a-z0-9][a-z0-9-]*" required>
<label>Từ khoá chính</label><input name="keyword">
<label>Ghi chú cho người viết</label><textarea name="notes" style="min-height:20vh"></textarea>
<button>Chạy job (GitHub Actions)</button></div></form>
<p class="m">Quy trình: Gemini viết → lint (kit corpus) → Claude soát/sửa → lint lại → tạo hero → commit vào <code>automation/queue/seo</code> + PLAN.csv. Không đăng thẳng. ~5–10 phút.</p>`);
  }

  if (r === 'POST /ai') {
    const fd = await request.formData();
    const slug = String(fd.get('slug') || '').trim(), topic = String(fd.get('topic') || '').trim();
    if (!isSlug(slug) || !topic) return P('Lỗi', msg('err', 'Cần slug hợp lệ và chủ đề.'));
    const exists = await G.shasAt([`${BLOG_DIR}/${slug}.md`, `${QUEUE_SEO}/${slug}.md`], G.branch);
    if (Object.values(exists).some(Boolean)) return P('Lỗi', msg('err', 'Slug đã tồn tại.'));
    const jobId = Date.now().toString(36);
    await G.dispatch(AI_WORKFLOW, { job_id: jobId, slug, topic: topic.slice(0, 300), keyword: String(fd.get('keyword') || '').slice(0, 120), notes: String(fd.get('notes') || '').slice(0, 2000), requested_by: auth.email });
    return P('Đã gửi job', msg('ok', `Job <b>${jobId}</b> (${esc(slug)}) đã gửi. <a href="/jobs">Xem trạng thái</a>`));
  }

  if (r === 'GET /jobs') {
    const runs = await G.runs(AI_WORKFLOW, 25).catch((e) => { throw new Error('Chưa đọc được workflow ' + AI_WORKFLOW + ' (đã thêm file workflow chưa?): ' + e.message); });
    const icon = (x) => x.status !== 'completed' ? '⏳ ' + x.status : x.conclusion === 'success' ? '✅' : '❌ ' + x.conclusion;
    return P('Job AI', `<div class="card">${runs.map((x) => `<div class="li"><span style="flex:0 0 90px">${icon(x)}</span><a href="${esc(x.html_url)}">${esc(x.display_title)}</a><small>${esc(x.created_at.replace('T', ' ').slice(0, 16))}Z</small></div>`).join('') || '<p class="m">Chưa có job.</p>'}</div><p><a href="/jobs">↻ Làm mới</a></p>`);
  }

  return new Response('404', { status: 404 });
}

function backForm(path, sha, text) {
  return `<form method="post" action="/save"><input type="hidden" name="path" value="${esc(path)}"><input type="hidden" name="sha" value="${esc(sha)}"><textarea name="text">${esc(text)}</textarea><button>Lưu lại</button></form>`;
}
