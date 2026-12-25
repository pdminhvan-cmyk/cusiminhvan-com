import test from 'node:test';
import assert from 'node:assert/strict';
import { gh, Conflict } from '../src/github.js';

// fetch giả: mô phỏng GraphQL của GitHub
function fakeGitHub({ head = 'H1', files = {}, mutationFails = 0 } = {}) {
  const calls = { mutations: 0, inputs: [] };
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    const q = body.query;
    let data;
    if (q.includes('createCommitOnBranch')) {
      calls.mutations++; calls.inputs.push(body.variables.i);
      if (mutationFails-- > 0) return new Response(JSON.stringify({ errors: [{ message: 'Expected branch to point to "H1" but it did not' }] }), { status: 200 });
      data = { createCommitOnBranch: { commit: { oid: 'C2', url: 'u' } } };
    } else if (q.includes('ref(qualifiedName')) data = { repository: { ref: { target: { oid: head } } } };
    else {
      const repo = {};
      for (const m of q.matchAll(/(f\d+):object\(expression:("(?:[^"\\]|\\.)*")\)/g)) { const p = JSON.parse(m[2]).split(':').slice(1).join(':'); repo[m[1]] = files[p] ? { oid: files[p] } : null; }
      data = { repository: repo };
    }
    return new Response(JSON.stringify({ data }), { status: 200 });
  };
  return { fetchImpl, calls };
}
const env = { GITHUB_TOKEN: 't' };

test('commit: SHA khớp -> gửi mutation với expectedHeadOid', async () => {
  const f = fakeGitHub({ files: { 'src/content/blog/a.md': 'S1' } });
  const c = await gh(env, f.fetchImpl).commit([{ path: 'src/content/blog/a.md', text: 'x', expectedSha: 'S1' }], 'm');
  assert.equal(c.oid, 'C2');
  assert.equal(f.calls.mutations, 1);
  assert.equal(f.calls.inputs[0].expectedHeadOid, 'H1');
});

test('commit: SHA lệch -> Conflict 409, KHÔNG gửi mutation', async () => {
  const f = fakeGitHub({ files: { 'src/content/blog/a.md': 'S2' } });
  await assert.rejects(gh(env, f.fetchImpl).commit([{ path: 'src/content/blog/a.md', text: 'x', expectedSha: 'S1' }], 'm'), (e) => e instanceof Conflict && e.status === 409 && e.conflicts[0].actual === 'S2');
  assert.equal(f.calls.mutations, 0);
});

test('commit: tạo mới nhưng file đã tồn tại -> Conflict', async () => {
  const f = fakeGitHub({ files: { 'automation/queue/seo/n.md': 'S9' } });
  await assert.rejects(gh(env, f.fetchImpl).commit([{ path: 'automation/queue/seo/n.md', text: 'x', expectedSha: null }], 'm'), Conflict);
  assert.equal(f.calls.mutations, 0);
});

test('commit: head đổi giữa chừng -> thử lại sau khi kiểm SHA lại', async () => {
  const f = fakeGitHub({ files: { 'src/content/blog/a.md': 'S1' }, mutationFails: 1 });
  const c = await gh(env, f.fetchImpl).commit([{ path: 'src/content/blog/a.md', text: 'x', expectedSha: 'S1' }], 'm');
  assert.equal(c.oid, 'C2'); assert.equal(f.calls.mutations, 2);
});

test('commit: đường dẫn ngoài whitelist bị từ chối', async () => {
  const f = fakeGitHub();
  await assert.rejects(gh(env, f.fetchImpl).commit([{ path: '.github/workflows/deploy.yml', text: 'x', expectedSha: null }], 'm'), /không được phép/);
  assert.equal(f.calls.mutations, 0);
});
