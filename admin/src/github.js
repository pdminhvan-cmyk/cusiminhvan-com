// github.js — mọi đọc/ghi site đi qua GitHub API (không clone, không wrangler).
// Ghi = GraphQL createCommitOnBranch với expectedHeadOid + kiểm SHA từng file (optimistic concurrency).
import { findConflicts, b64encodeUtf8, isWritablePath } from './guards.js';

export class Conflict extends Error {
  constructor(conflicts) { super('Xung đột: file đã bị thay đổi trên GitHub sau khi bạn mở. Tải lại rồi sửa lại.'); this.conflicts = conflicts; this.status = 409; }
}

export function gh(env, fetchImpl = fetch) {
  const owner = env.GH_OWNER || 'pdminhvan-cmyk';
  const repo = env.GH_REPO || 'cusiminhvan-com';
  const branch = env.GH_BRANCH || 'main';
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    'User-Agent': 'cusi-admin',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  async function rest(path, init = {}) {
    const r = await fetchImpl(`https://api.github.com/repos/${owner}/${repo}${path}`, { ...init, headers: { ...headers, ...(init.body ? { 'content-type': 'application/json' } : {}) } });
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(`GitHub ${r.status}: ${j.message || ''}`); e.status = r.status; throw e; }
    return j;
  }

  async function gql(query, variables = {}) {
    const r = await fetchImpl('https://api.github.com/graphql', { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.errors) { const e = new Error('GitHub GraphQL: ' + (j.errors?.map((x) => x.message).join('; ') || r.status)); e.gqlErrors = j.errors; throw e; }
    return j.data;
  }

  async function head() {
    const d = await gql(`query($o:String!,$r:String!,$b:String!){repository(owner:$o,name:$r){ref(qualifiedName:$b){target{oid}}}}`, { o: owner, r: repo, b: 'refs/heads/' + branch });
    return d.repository.ref.target.oid;
  }

  // Danh sách file trong thư mục (name, oid). Không giới hạn 1000 như contents API.
  async function listDir(dir, ref = branch) {
    const d = await gql(`query($o:String!,$r:String!,$e:String!){repository(owner:$o,name:$r){object(expression:$e){... on Tree{entries{name oid type}}}}}`, { o: owner, r: repo, e: `${ref}:${dir}` });
    return (d.repository.object?.entries || []).filter((e) => e.type === 'blob').map((e) => ({ name: e.name, sha: e.oid }));
  }

  // Đọc file text: {text, sha} hoặc null
  async function readFile(path, ref = branch) {
    const d = await gql(`query($o:String!,$r:String!,$e:String!){repository(owner:$o,name:$r){object(expression:$e){... on Blob{oid text isBinary isTruncated}}}}`, { o: owner, r: repo, e: `${ref}:${path}` });
    const b = d.repository.object; if (!b) return null;
    if (b.isTruncated || b.isBinary) {
      const j = await rest(`/contents/${encodeURI(path)}?ref=${encodeURIComponent(ref)}`);
      return { sha: j.sha, text: null, binary: true, size: j.size };
    }
    return { text: b.text, sha: b.oid };
  }

  // SHA blob của nhiều path tại 1 commit — 1 request GraphQL (alias).
  async function shasAt(paths, ref) {
    if (!paths.length) return {};
    const parts = paths.map((p, i) => `f${i}:object(expression:${JSON.stringify(ref + ':' + p)}){oid}`).join(' ');
    const d = await gql(`query($o:String!,$r:String!){repository(owner:$o,name:$r){${parts}}}`, { o: owner, r: repo });
    const out = {}; paths.forEach((p, i) => { out[p] = d.repository['f' + i]?.oid ?? null; });
    return out;
  }

  /**
   * changes: [{path, text? | base64?, delete?:true, expectedSha: string|null}]
   * expectedSha bắt buộc (null = file chưa được tồn tại). Lệch -> Conflict (409), KHÔNG ghi.
   */
  async function commit(changes, message, { retries = 2 } = {}) {
    for (const c of changes) if (!isWritablePath(c.path)) throw Object.assign(new Error('Đường dẫn không được phép ghi: ' + c.path), { status: 400 });
    for (let attempt = 0; ; attempt++) {
      const h = await head();
      const actual = await shasAt(changes.map((c) => c.path), h);
      const conflicts = findConflicts(changes, actual);
      if (conflicts.length) throw new Conflict(conflicts);
      const additions = changes.filter((c) => !c.delete).map((c) => ({ path: c.path, contents: c.base64 ?? b64encodeUtf8(c.text) }));
      const deletions = changes.filter((c) => c.delete).map((c) => ({ path: c.path }));
      try {
        const d = await gql(`mutation($i:CreateCommitOnBranchInput!){createCommitOnBranch(input:$i){commit{oid url}}}`, {
          i: { branch: { repositoryNameWithOwner: `${owner}/${repo}`, branchName: branch }, expectedHeadOid: h, message: { headline: message.slice(0, 200) }, fileChanges: { additions, deletions } },
        });
        return d.createCommitOnBranch.commit;
      } catch (e) {
        // main vừa có commit khác (expectedHeadOid lệch) -> kiểm lại SHA từng file ở head mới rồi thử lại
        if (attempt < retries && /expected|head|oid/i.test(e.message)) continue;
        throw e;
      }
    }
  }

  async function dispatch(workflow, inputs) {
    return rest(`/actions/workflows/${workflow}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: branch, inputs }) });
  }
  async function runs(workflow, n = 20) {
    const j = await rest(`/actions/workflows/${workflow}/runs?per_page=${n}`);
    return j.workflow_runs || [];
  }

  return { owner, repo, branch, rest, gql, head, listDir, readFile, shasAt, commit, dispatch, runs };
}
