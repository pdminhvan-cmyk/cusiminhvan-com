// guards.js — logic thuần (không I/O) cho cusi-admin: frontmatter, chặn pubDate tương lai,
// kiểm SHA (optimistic concurrency), chuyển bài queue -> blog. Có unit test ở admin/test.

export const BLOG_DIR = 'src/content/blog';
export const QUEUE_SEO = 'automation/queue/seo';
export const QUEUE_TP = 'automation/queue/tong-phai';
export const PLAN_CSV = 'automation/queue/PLAN.csv';

// File "giao diện" được sửa (whitelist). Thuật ngữ = src/content/reference/*.md.
export const SITE_FILES = {
  menu: { path: 'src/data/menu.json', ten: 'Menu đầu trang', loai: 'json' },
  footer: { path: 'src/data/footer.json', ten: 'Chân trang', loai: 'json' },
  'gioi-thieu': { path: 'src/data/gioi-thieu.md', ten: 'Trang Giới thiệu', loai: 'md' },
  'danh-muc': { path: 'src/config.ts', ten: 'Danh mục (categories/subcategories)', loai: 'ts' },
  'content-config': { path: 'src/content/config.ts', ten: 'Schema + enum category', loai: 'ts' },
};

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,120}$/;
export const isSlug = (s) => typeof s === 'string' && SLUG_RE.test(s);

// Đường dẫn được phép ghi từ admin. Mọi thứ khác bị từ chối.
export function isWritablePath(p) {
  if (typeof p !== 'string' || p.includes('..') || p.startsWith('/') || p.includes('\\')) return false;
  if (Object.values(SITE_FILES).some((f) => f.path === p)) return true;
  return [
    /^src\/content\/blog\/[a-z0-9][a-z0-9-]*\.mdx?$/,
    /^src\/content\/reference\/[a-z0-9][a-z0-9-]*\.md$/,
    /^automation\/queue\/(seo|tong-phai)\/[a-z0-9][a-z0-9-]*\.md$/,
    /^automation\/queue\/PLAN\.csv$/,
    /^public\/images\/posts\/[a-z0-9][a-z0-9-]*\.(webp|jpg|jpeg|png)$/,
  ].some((r) => r.test(p));
}

export function splitFm(text) {
  const m = String(text).match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { fm: m[1], body: m[2] } : null;
}

export function fmField(fm, key) {
  const m = fm.match(new RegExp('^' + key + ':[ \\t]*(.*)$', 'm'));
  if (!m) return null;
  let v = m[1].trim();
  if (/^".*"$/.test(v)) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
  else if (/^'.*'$/.test(v)) v = v.slice(1, -1);
  return v;
}

export function setFmField(text, key, value) {
  const p = splitFm(text); if (!p) throw new Error('Không có frontmatter');
  const line = value === null ? null : `${key}: ${value}`;
  const re = new RegExp('^' + key + ':.*$', 'm');
  let fm = p.fm;
  if (re.test(fm)) fm = line === null ? fm.replace(new RegExp('^' + key + ':.*\\r?\\n?', 'm'), '') : fm.replace(re, line);
  else if (line !== null) fm = fm + '\n' + line;
  return `---\n${fm.replace(/\n+$/, '')}\n---\n${p.body}`;
}

export function parseDate(v) {
  if (v == null || v === '') return null;
  const d = new Date(String(v).replace(/^"|"$/g, ''));
  return Number.isNaN(d.getTime()) ? NaN : d;
}

// Giờ VN dạng 2026-12-25T06:00:00+07:00
export function vnIso(d = new Date()) {
  const t = new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 19);
  return t + '+07:00';
}

/**
 * Chặn pubDate tương lai cho bài trong src/content/blog.
 * - pubDate mới > now  VÀ khác pubDate cũ  -> chặn (đặt lịch phải đi qua automation/queue).
 * - Bài kho cũ đã có pubDate tương lai (index:false, hẹn lịch) mà KHÔNG đổi ngày -> cho qua.
 * Trả về null nếu OK, hoặc chuỗi lỗi.
 */
export function checkPubDate(path, newText, oldText, now = new Date()) {
  if (!path.startsWith(BLOG_DIR + '/')) return null;
  const p = splitFm(newText); if (!p) return 'Bài thiếu frontmatter (--- ... ---).';
  const nv = fmField(p.fm, 'pubDate');
  const nd = parseDate(nv);
  if (nd === null) return 'Thiếu pubDate.';
  if (Number.isNaN(nd)) return `pubDate không hợp lệ: ${nv}`;
  if (nd.getTime() <= now.getTime() + 5 * 60e3) return null; // lệch đồng hồ 5 phút
  const op = oldText ? splitFm(oldText) : null;
  const od = op ? parseDate(fmField(op.fm, 'pubDate')) : null;
  if (od && !Number.isNaN(od) && od.getTime() === nd.getTime()) return null;
  return `pubDate ${nv} ở tương lai — không được đặt lịch trực tiếp trong src/content/blog. Hãy để bài trong hàng đợi automation/queue (daily-publish 23:00 UTC tự đăng) hoặc đặt pubDate ≤ bây giờ.`;
}

export function validateText(path, text) {
  if (path.endsWith('.json')) { try { JSON.parse(text); } catch (e) { return 'JSON lỗi: ' + e.message; } }
  if (/\.mdx?$/.test(path) && (path.startsWith(BLOG_DIR) || path.startsWith('automation/queue/') || path.startsWith('src/content/reference/'))) {
    const p = splitFm(text); if (!p) return 'Thiếu frontmatter.';
    if (!fmField(p.fm, 'title')) return 'Thiếu title.';
  }
  return null;
}

/**
 * Optimistic concurrency: so SHA client gửi lên (expected) với SHA hiện tại trên main (actual).
 * expected: null/'' = file phải CHƯA tồn tại (tạo mới). actual: null = file không có.
 * Trả về danh sách xung đột [{path, expected, actual}].
 */
export function findConflicts(changes, actualShas) {
  const out = [];
  for (const c of changes) {
    if (c.expectedSha === undefined) { out.push({ path: c.path, expected: '(thiếu)', actual: actualShas[c.path] ?? null }); continue; }
    const exp = c.expectedSha || null;
    const act = actualShas[c.path] ?? null;
    if (exp !== act) out.push({ path: c.path, expected: exp, actual: act });
  }
  return out;
}

// Chuyển 1 bài từ queue sang blog (giống automation/daily.mjs): pubDate = giờ đăng, bỏ index:false.
export function publishTransform(text, now = new Date()) {
  let t = setFmField(text, 'pubDate', vnIso(now));
  const p = splitFm(t);
  if (/^index:\s*false\s*$/m.test(p.fm)) t = setFmField(t, 'index', null);
  return t;
}

export function parseCsv(txt) {
  const rows = []; let row = [], f = '', q = false;
  txt = String(txt).replace(/^\uFEFF/, '');
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const [h, ...rest] = rows.filter((r) => r.length > 1);
  if (!h) return [];
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k.trim(), (r[i] ?? '').trim()])));
}

export const csvCell = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';

// Base64 UTF-8 an toàn cho Workers
export function b64encodeUtf8(str) {
  const bytes = new TextEncoder().encode(str); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function b64decodeUtf8(b64) {
  const bin = atob(String(b64).replace(/\s/g, '')); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
