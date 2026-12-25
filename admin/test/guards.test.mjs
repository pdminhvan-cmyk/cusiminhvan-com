import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPubDate, findConflicts, publishTransform, isWritablePath, splitFm, fmField, b64encodeUtf8, b64decodeUtf8, parseCsv } from '../src/guards.js';

const NOW = new Date('2026-12-25T08:00:00Z');
const post = (d, extra = '') => `---\ntitle: "Bài"\npubDate: ${d}\n${extra}---\n\nThân bài\n`;
const P = 'src/content/blog/x.md';

test('pubDate quá khứ / hiện tại: cho qua', () => {
  assert.equal(checkPubDate(P, post('2026-12-24T06:00:00+07:00'), null, NOW), null);
  assert.equal(checkPubDate(P, post('2026-12-25T15:00:00+07:00'), null, NOW), null); // = NOW
});
test('pubDate tương lai mới: chặn', () => {
  assert.match(checkPubDate(P, post('2027-01-01T06:00:00+07:00'), post('2026-12-01T06:00:00+07:00'), NOW), /tương lai/);
  assert.match(checkPubDate(P, post('2027-01-01'), null, NOW), /tương lai/);
});
test('bài kho đã hẹn lịch tương lai, không đổi ngày: cho qua', () => {
  const old = post('2028-03-01T06:00:00+07:00', 'index: false\n');
  const neu = old.replace('Thân bài', 'Thân bài đã sửa');
  assert.equal(checkPubDate(P, neu, old, NOW), null);
});
test('bài kho tương lai nhưng dời sang ngày tương lai khác: chặn', () => {
  assert.match(checkPubDate(P, post('2028-04-01T06:00:00+07:00'), post('2028-03-01T06:00:00+07:00'), NOW), /tương lai/);
});
test('pubDate thiếu / hỏng', () => {
  assert.match(checkPubDate(P, '---\ntitle: a\n---\nx', null, NOW), /Thiếu pubDate/);
  assert.match(checkPubDate(P, post('ngày mai'), null, NOW), /không hợp lệ/);
});
test('ngoài src/content/blog (queue) không áp luật pubDate', () => {
  assert.equal(checkPubDate('automation/queue/seo/x.md', post('2099-01-01'), null, NOW), null);
});

test('findConflicts: SHA khớp -> rỗng', () => {
  assert.deepEqual(findConflicts([{ path: 'a', expectedSha: 's1' }, { path: 'b', expectedSha: null }], { a: 's1', b: null }), []);
});
test('findConflicts: SHA lệch -> xung đột', () => {
  const c = findConflicts([{ path: 'a', expectedSha: 's1' }], { a: 's2' });
  assert.deepEqual(c, [{ path: 'a', expected: 's1', actual: 's2' }]);
});
test('findConflicts: tạo mới nhưng file đã có -> xung đột', () => {
  assert.equal(findConflicts([{ path: 'n', expectedSha: null }], { n: 'zz' }).length, 1);
});
test('findConflicts: sửa nhưng file đã bị xoá -> xung đột', () => {
  assert.equal(findConflicts([{ path: 'a', expectedSha: 's1' }], { a: null }).length, 1);
});
test('findConflicts: thiếu expectedSha -> coi là xung đột (không ghi mù)', () => {
  assert.equal(findConflicts([{ path: 'a' }], { a: 's1' }).length, 1);
});

test('publishTransform: pubDate = giờ VN hiện tại, bỏ index:false', () => {
  const t = publishTransform(post('2099-01-01T06:00:00+07:00', 'index: false\ndraft: false\n'), NOW);
  const fm = splitFm(t).fm;
  assert.equal(fmField(fm, 'pubDate'), '2026-12-25T15:00:00+07:00');
  assert.equal(/^index:/m.test(fm), false);
  assert.equal(fmField(fm, 'draft'), 'false');
  assert.match(t, /Thân bài/);
  assert.equal(checkPubDate(P, t, null, NOW), null);
});

test('isWritablePath: whitelist', () => {
  for (const ok of ['src/content/blog/a-b.md', 'automation/queue/seo/x.md', 'automation/queue/PLAN.csv', 'src/data/menu.json', 'src/config.ts', 'public/images/posts/a-hero-v1.webp', 'src/content/reference/a.md'])
    assert.equal(isWritablePath(ok), true, ok);
  for (const bad of ['.github/workflows/deploy.yml', 'src/content/blog/../../x.md', '/etc/passwd', 'package.json', 'src/pages/index.astro', 'automation/daily.mjs', 'admin/src/worker.js'])
    assert.equal(isWritablePath(bad), false, bad);
});

test('base64 UTF-8 khứ hồi tiếng Việt', () => {
  const s = 'Niệm Phật — 108 phiền não 🙏';
  assert.equal(b64decodeUtf8(b64encodeUtf8(s)), s);
});
test('parseCsv', () => {
  assert.deepEqual(parseCsv('"order","slug"\n"1","a"\n"2","b ""c"""\n'), [{ order: '1', slug: 'a' }, { order: '2', slug: 'b "c"' }]);
});
