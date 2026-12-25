// deploy-cusi.mjs — deploy AN TOAN cho cusiminhvan (dung chung MOI may).
// Quy tac: GitHub = nguon goc. LUON sync truoc khi build+deploy, KHONG deploy ban cu de khoi de nhau.
// Chay: node deploy-cusi.mjs            (sync + build + deploy)
//       node deploy-cusi.mjs --push     (commit+push thay doi local TRUOC, roi deploy)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\//, ''));
const ROOT = path.resolve(HERE, '..');
const run = (c, o = {}) => execSync(c, { stdio: 'pipe', encoding: 'utf8', cwd: HERE, ...o }).trim();
// stderr con -> stdout: PowerShell 5.1 (khi goi kem 2>&1) coi moi dong stderr (git progress, canh bao wrangler) la loi -> exit 1 du deploy OK
const sh  = (c, o = {}) => { console.log('$ ' + c); return execSync(c, { stdio: ['inherit', 'inherit', 1], cwd: HERE, ...o }); };

// 0) nap token tu .env-autoblog
const envf = path.join(ROOT, '.env-autoblog');
if (fs.existsSync(envf)) for (const l of fs.readFileSync(envf, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/); if (m) process.env[m[1]] = m[2].trim(); }
if (!process.env.CLOUDFLARE_API_TOKEN) { console.error('THIEU CLOUDFLARE_API_TOKEN trong ../.env-autoblog'); process.exit(1); }

// 0b) KHOA DEPLOY ../_deploy.lock — chi 1 tien trinh deploy tren may tai 1 thoi diem.
//   - Co khoa cua nguoi khac -> dung (ma 5), KHONG tu xoa. Khoa ket (tien trinh da chet) -> xoa tay file khoa.
//   - Tien trinh cha da giu khoa (vd cusi-admin) truyen CUSI_DEPLOY_LOCK_TOKEN = token trong file khoa -> duoc chay.
//   - Khong co khoa -> tu tao, tu nha khi thoat.
const LOCK = path.join(ROOT, '_deploy.lock');
{
  const heldTok = process.env.CUSI_DEPLOY_LOCK_TOKEN;
  let cur = null; try { cur = JSON.parse(fs.readFileSync(LOCK, 'utf8')); } catch { cur = fs.existsSync(LOCK) ? {} : null; }
  if (cur && !(heldTok && cur.token === heldTok)) {
    console.error(`_deploy.lock DANG BI GIU boi ${cur.who || '?'} (job ${cur.job || '?'}, may ${cur.host || '?'}, pid ${cur.pid || '?'}, luc ${cur.at || '?'}). Cho xong roi chay lai. Neu tien trinh do da chet: xoa tay ${LOCK}`);
    process.exit(5);
  }
  if (!cur) {
    try { fs.writeFileSync(LOCK, JSON.stringify({ who: 'deploy-cusi', host: os.hostname(), pid: process.pid, at: new Date().toISOString() }, null, 2), { flag: 'wx' }); }
    catch { console.error('_deploy.lock vua bi tien trinh khac tao - dung (ma 5).'); process.exit(5); }
    process.on('exit', () => { try { const l = JSON.parse(fs.readFileSync(LOCK, 'utf8')); if (l.pid === process.pid && l.who === 'deploy-cusi') fs.rmSync(LOCK, { force: true }); } catch {} });
    process.on('SIGINT', () => process.exit(130));
  }
}

// auth git: fetch/pull tu URL co PAT (repo private), KHONG luu PAT vao .git/config, KHONG treo hoi mat khau
const GH_USER = process.env.GITHUB_USER, GH_PAT = process.env.GITHUB_PAT;
const GH_REPO = 'github.com/pdminhvan-cmyk/cusiminhvan-com.git';
const GH_AUTH = (GH_USER && GH_PAT) ? `https://${GH_USER}:${GH_PAT}@${GH_REPO}` : `https://${GH_REPO}`;
// che PAT khoi log (token van trong list rotate, nhung khong in ra)
const maskTok = (x) => { let o = String(x ?? ''); for (const t of [GH_PAT, process.env.CLOUDFLARE_API_TOKEN]) if (t) o = o.split(t).join('***'); return o.replace(/(gh[pousr]_|github_pat_)[A-Za-z0-9_]+/g, '$1***').replace(/(https?:\/\/[^\s:@\/]+:)[^\s@\/]+@/g, '$1***@'); };
// lenh mang (fetch/push) co token: thu lai toi da 3 lan (nghi 5s, 15s); loi KHONG in lenh/token
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const shMasked = (c, label) => {
  for (let i = 1; ; i++) {
    console.log('$ ' + label + (i > 1 ? ` (lan ${i})` : ''));
    try { return execSync(c, { stdio: ['ignore', 'inherit', 'pipe'], cwd: HERE, encoding: 'utf8' }); }
    catch (e) {
      console.error(maskTok(e.stderr || '').trim() + `\n${label} LOI (exit ${e.status ?? '?'})`);
      if (i >= 3) { const err = new Error(label + ' that bai sau 3 lan'); err.stack = err.message; throw err; }
      sleepSync(i === 1 ? 5000 : 15000);
    }
  }
};
process.on('uncaughtException', (e) => { console.error(maskTok(e && (e.stack || e.message) || e)); process.exit(1); });
const fetchOrigin = () => shMasked(`git fetch ${GH_AUTH} main:refs/remotes/origin/main`, 'git fetch origin main (auth)');

// 1) --push: commit (neu co file sua) + dong bo + day MOI commit chua len GitHub
if (process.argv.includes('--push')) {
  const dirty = run('git status --porcelain');
  if (dirty) {
    sh('git add -A');
    try { sh(`git -c user.email="bot@cusi" -c user.name="cusi-bot" commit -m "${(process.env.CUSI_DEPLOY_MSG || 'content: cap nhat truoc khi deploy').replace(/[^\w :().,-]/g, '')}"`); } catch {}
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
