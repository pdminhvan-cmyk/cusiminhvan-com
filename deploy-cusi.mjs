// deploy-cusi.mjs — deploy AN TOAN cho cusiminhvan (dung chung MOI may).
// Quy tac: GitHub = nguon goc. LUON sync truoc khi build+deploy, KHONG deploy ban cu de khoi de nhau.
// Chay: node deploy-cusi.mjs            (sync + build + deploy)
//       node deploy-cusi.mjs --push     (commit+push thay doi local TRUOC, roi deploy)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\//, ''));
const ROOT = path.resolve(HERE, '..');
const run = (c, o = {}) => execSync(c, { stdio: 'pipe', encoding: 'utf8', cwd: HERE, ...o }).trim();
const sh  = (c, o = {}) => { console.log('$ ' + c); return execSync(c, { stdio: 'inherit', cwd: HERE, ...o }); };

// 0) nap token tu .env-autoblog
const envf = path.join(ROOT, '.env-autoblog');
if (fs.existsSync(envf)) for (const l of fs.readFileSync(envf, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/); if (m) process.env[m[1]] = m[2].trim(); }
if (!process.env.CLOUDFLARE_API_TOKEN) { console.error('THIEU CLOUDFLARE_API_TOKEN trong ../.env-autoblog'); process.exit(1); }

// auth git: fetch/pull tu URL co PAT (repo private), KHONG luu PAT vao .git/config, KHONG treo hoi mat khau
const GH_USER = process.env.GITHUB_USER, GH_PAT = process.env.GITHUB_PAT;
const GH_REPO = 'github.com/vuaivn/cusiminhvan-com.git';
const GH_AUTH = (GH_USER && GH_PAT) ? `https://${GH_USER}:${GH_PAT}@${GH_REPO}` : `https://${GH_REPO}`;
// che PAT khoi log (token van trong list rotate, nhung khong in ra)
const shMasked = (c, label) => { console.log('$ ' + label); return execSync(c, { stdio: 'inherit', cwd: HERE }); };
const fetchOrigin = () => shMasked(`git fetch ${GH_AUTH} main:refs/remotes/origin/main`, 'git fetch origin main (auth)');

// 1) --push: commit (neu co file sua) + dong bo + day MOI commit chua len GitHub
if (process.argv.includes('--push')) {
  const dirty = run('git status --porcelain');
  if (dirty) {
    sh('git add -A');
    try { sh('git -c user.email="bot@cusi" -c user.name="cusi-bot" commit -m "content: cap nhat truoc khi deploy"'); } catch {}
  }
  // dong bo bai cua may khac TRUOC khi push (bai khac file -> git tu gop)
  fetchOrigin();
  try { sh('git -c user.email="bot@cusi" -c user.name="cusi-bot" rebase origin/main'); }
  catch { console.error('XUNG DOT khi rebase (2 may sua cung file). Dung lai — hop nhat tay roi chay lai.'); process.exit(4); }
  // push neu local co commit CHUA day (du da commit tu truoc, khong con file dirty)
  const ahead = Number(run('git rev-list --count origin/main..HEAD') || '0');
  if (ahead > 0) {
    shMasked(`git push ${GH_AUTH} HEAD:main`, 'git push origin HEAD:main (auth)');
    console.log(`Da push ${ahead} commit.`);
  } else console.log('Local da khop origin — khong co commit nao de push.');
}

// 2) SYNC: bat buoc dong bo voi origin/main truoc khi deploy
fetchOrigin();
const local = run('git rev-parse HEAD');
const remote = run('git rev-parse origin/main');
if (local !== remote) {
  const base = run('git merge-base HEAD origin/main');
  if (base === local) { console.log('Local dang CU hon origin -> merge ff-only'); sh('git merge --ff-only origin/main'); }
  else if (base === remote) { console.log('CANH BAO: local DANG VUOT origin (co commit chua push). Chay lai voi --push de day len truoc.'); process.exit(2); }
  else { console.error('LECH NHANH (diverged) local vs origin. Dung lai — can hop nhat tay (git pull / rebase) roi chay lai.'); process.exit(3); }
}

// 3) build + sinh index tim kiem (pagefind) + deploy
sh('cmd /c "node_modules\\.bin\\astro build"');
sh('cmd /c "node_modules\\.bin\\pagefind --site dist"');
sh('cmd /c "node_modules\\.bin\\wrangler pages deploy dist --project-name=cusiminhvan-com --branch=main --commit-dirty=true"');

// 4) verify
try { const code = run('cmd /c "curl -s -o NUL -w %{http_code} https://cusiminhvan.com/?x=%RANDOM%"'); console.log('Live cusiminhvan.com -> HTTP ' + code); } catch {}
console.log('DONE deploy. HEAD=' + run('git rev-parse --short HEAD'));
