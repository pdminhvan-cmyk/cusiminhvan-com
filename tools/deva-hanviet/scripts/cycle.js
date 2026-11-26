// Continuous batch runner (Vũ 2026-11-25: deploy prod automatically when ALL checks pass). Resumable via state.json.
// node cycle.js            -> run (or resume) ONE batch end-to-end, fail-closed. Exit 0 ok, 1 batch failed, 2 nothing left, 9 stop (2 failures in a row)
const {execSync,execFileSync}=require('child_process');const fs=require('fs'),path=require('path');
const P=path.join(__dirname,'..');const REPO=path.resolve(P,'../../../workspace-builtwebsite/cusiminhvan-com');
const BLOG=path.join(REPO,'src/content/blog');const STATE=path.join(P,'state.json');const LEDGER=path.join(P,'ledger.md');
const PREVIEW='https://preview-sample.cusiminhvan-com.pages.dev',PROD='https://cusiminhvan.com';
const now=()=>new Date().toISOString();
const sh=(c,o={})=>execSync(c,{cwd:REPO,stdio:['ignore','pipe','pipe'],maxBuffer:1<<28,...o}).toString();
const S=fs.existsSync(STATE)?JSON.parse(fs.readFileSync(STATE,'utf8')):{batches:{},skipFiles:{},failStreak:0,tempChars:''};
const save=()=>{fs.writeFileSync(STATE+'.tmp',JSON.stringify(S,null,1),'utf8');fs.renameSync(STATE+'.tmp',STATE);writeLedger()};
const ENV=Object.fromEntries(fs.readFileSync(path.resolve(REPO,'../.env-autoblog'),'utf8').split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.split('=')[0],l.slice(l.indexOf('=')+1).trim()]));
const num=f=>+f.match(/^(?:mn|ma|sa)(\d+)/)[1];
const slug=f=>f.replace(/\.md$/,'');
function remaining(){const fl=fs.readdirSync(BLOG);const txt=f=>sh(`git show main:src/content/blog/${f}`);
  const mn=fl.filter(f=>/^mn\d/.test(f)&&!S.skipFiles[f]).sort((a,b)=>num(a)-num(b)).filter(f=>!txt(f).includes('pali-deva'));
  const ma=fl.filter(f=>/^(ma|sa)\d/.test(f)&&!S.skipFiles[f]).sort((a,b)=>a.slice(0,2)===b.slice(0,2)?num(a)-num(b):(a.startsWith('ma')?-1:1)).filter(f=>{const t=txt(f);return /class="han"/.test(t)&&!t.includes('class="hanviet"')});
  return {mn,ma}}
function openItems(){const fl=fs.readdirSync(BLOG).filter(f=>/^(ma|sa)\d/.test(f)).map(f=>path.join(BLOG,f));
  try{return JSON.parse(execFileSync('node',[path.join(__dirname,'openitems.js'),...fl],{maxBuffer:1<<26}).toString())}catch(e){return [{file:'(openitems error)',box:{},temp:{}}]}}
function writeLedger(){let L=fs.readFileSync(LEDGER,'utf8');
  L=L.replace(/^NEXT:.*\n/,'');
  const B=S.batches[S.current]||{};const nb=Object.keys(S.batches).length;
  const next=S.next||'(xem state.json)';
  let auto=`<!-- AUTO-START (cycle.js ghi, đừng sửa tay) -->\n## Trạng thái chạy liên tục (cập nhật ${now()})\n- Đợt hiện tại: ${S.current||'-'} — phase **${B.phase||'-'}**${B.tag?`, tag ${B.tag}`:''}${B.merge?`, merge ${B.merge}`:''}. Chuỗi lỗi liền: ${S.failStreak}.\n- State đầy đủ (resume): \`state.json\`. Resume: \`node scripts/cycle.js\` (tự tiếp tục đúng phase; bài status done không làm lại).\n\n| Bài | Trạng thái | Commit | Lúc | Ghi chú |\n|---|---|---|---|---|\n`;
  for(const p of B.posts||[])auto+=`| ${p.file} | ${p.status} | ${p.commit||''} | ${p.at||''} | ${(p.note||'').replace(/\|/g,'/')} |\n`;
  auto+=`\n### Các đợt (chạy liên tục)\n`;for(const [k,b] of Object.entries(S.batches))auto+=`- ${k}: ${b.phase}${b.result?' — '+b.result:''}${b.tag?' (tag '+b.tag+')':''}\n`;
  auto+=`\n### Bỏ qua vĩnh viễn\n${Object.entries(S.skipFiles).map(([f,r])=>`- ${f}: ${r}`).join('\n')||'- (không)'}\n`;
  const oi=S.openItems||[];let nbox=0,ntemp=0;
  auto+=`\n### OPEN ITEMS — chữ □ / âm tạm đang trên production (${S.openAt||'-'})\n`;
  for(const o of oi){nbox+=Object.values(o.box).reduce((a,b)=>a+b,0);ntemp+=Object.keys(o.temp).length;
    auto+=`- ${o.file}: ${Object.keys(o.box).length?'□ '+Object.entries(o.box).map(([c,n])=>c+'×'+n).join(' '):''}${Object.keys(o.temp).length?' | tạm: '+Object.entries(o.temp).map(([c,r])=>c+'='+r).join(', '):''}\n`}
  auto+=`- Tổng: □ ${nbox} chỗ, âm tạm ${ntemp} chữ-bài.\n<!-- AUTO-END -->\n`;
  if(/<!-- AUTO-START[\s\S]*?<!-- AUTO-END -->\n/.test(L))L=L.replace(/<!-- AUTO-START[\s\S]*?<!-- AUTO-END -->\n/,auto);else L=L.replace(/\n## Quy chuẩn/,'\n'+auto+'\n## Quy chuẩn');
  L=`NEXT: ${next}\n`+L;fs.writeFileSync(LEDGER+'.tmp',L,'utf8');fs.renameSync(LEDGER+'.tmp',LEDGER)}
function stripAdded(s){return s.replace(/\r/g,'')
  .replace(/^<p class="(pali-deva|hanviet)".*\n/gm,'').replace(/\n<p class="(pali-deva|hanviet)".*$/gm,'')
  .replace(/<span class="deva" lang="pi-Deva">[^<]*<\/span> /g,'').replace(/ <span class="hanviet-inline">\([^<]*\)<\/span>/g,'')}
const textContent=s=>s.replace(/\r/g,'').replace(/<[^>]+>/g,'');
function curl(url){try{return sh(`curl.exe -s -L --max-time 60 -w "\\n%{http_code}" "${url}"`)}catch(e){return '\n000'}}
const code=r=>r.slice(r.lastIndexOf('\n')+1).trim();
const sleep=s=>execSync(`node -e "setTimeout(()=>{},${s*1000})"`);
function wrangler(branch){const env={...process.env,CLOUDFLARE_API_TOKEN:ENV.CLOUDFLARE_API_TOKEN,CLOUDFLARE_ACCOUNT_ID:ENV.CLOUDFLARE_ACCOUNT_ID};
  for(let i=0;i<2;i++){try{return sh(`node_modules\\.bin\\wrangler.cmd pages deploy dist --project-name=cusiminhvan-com --branch=${branch} --commit-dirty=true`,{env,timeout:900000})}catch(e){console.error('wrangler fail',i,String(e.stderr||e).slice(-500));if(i)throw new Error('wrangler failed twice');sleep(30)}}}
function syncTools(){const T=path.join(REPO,'tools/deva-hanviet');
  for(const f of fs.readdirSync(path.join(P,'scripts')))fs.copyFileSync(path.join(P,'scripts',f),path.join(T,'scripts',f));
  for(const f of ['ledger.md','procedure.md'])fs.copyFileSync(path.join(P,f),path.join(T,f));
  for(const f of ['hanviet-db.json','hvdic-cache.json','manual.txt','manual2.txt','polyphone-context.json'])fs.copyFileSync(path.join(P,'data',f),path.join(T,'data',f))}

function main(){
  if(S.failStreak>=2){console.log('STOP: 2 failed batches in a row');process.exit(9)}
  let id=S.current;let B=id&&S.batches[id];
  if(!B||B.phase==='done'||B.phase==='failed'){
    const r=remaining();if(!r.mn.length&&!r.ma.length){S.next='HẾT bài. Còn open items.';S.openItems=openItems();S.openAt=now();save();process.exit(2)}
    const n=Math.max(3,...Object.keys(S.batches).map(k=>+k.replace('batch-','')))+1;id='batch-'+n;
    const mn=r.mn.slice(0,15);let ma=r.ma.slice(0,10);if(n===4&&r.ma.includes('ma88-kinh-cau-phap-cau-phap-kinh.md')&&!ma.includes('ma88-kinh-cau-phap-cau-phap-kinh.md'))ma=['ma88-kinh-cau-phap-cau-phap-kinh.md',...ma.slice(0,9)];
    B={phase:'prep',started:now(),posts:[...mn,...ma].map(f=>({file:f,status:'pending'}))};S.batches[id]=B;S.current=id;
    S.next=`${id}: làm ${B.posts.length} bài (${mn[0]||'-'}… / ${ma[0]||'-'}…) rồi build→preview→prod→verify→push`;save()}
  const fail=(why)=>{console.error('BATCH FAIL',id,why);
    try{sh('git checkout -f main')}catch{};if(B.tag&&B.phase!=='posts'&&B.phase!=='prep'){try{sh(`git reset --hard ${B.tag}`)}catch{}}
    B.phase='failed';B.result='LỖI: '+why;S.failStreak++;S.next=S.failStreak>=2?'DỪNG: 2 đợt liền lỗi — chờ Vũ':'đợt kế (node scripts/cycle.js)';save();process.exit(1)};
  try{
  if(B.phase==='prep'){sh('git checkout main');const st=sh('git status --porcelain -- src');if(st.trim())return fail('working tree src bẩn');
    try{sh(`git checkout -b ${id}`)}catch{sh(`git checkout ${id}`)}B.phase='posts';save()}
  if(B.phase==='posts'){sh(`git checkout ${id}`);
    for(const p of B.posts){if(p.status!=='pending'&&p.status!=='in-progress')continue;
      const full=path.join(BLOG,p.file);
      const prev=sh(`git log -1 --format=%h%x09%s -- "src/content/blog/${p.file}"`).trim();if(prev.endsWith(`${id}: ${p.file}`)){p.status='done';p.commit=prev.split('\t')[0];p.note='(resume: đã commit)';save();continue}
      sh(`git checkout -- "src/content/blog/${p.file}"`);// discard half-done work of an interrupted run
      p.status='in-progress';p.at=now();save();
      const isMN=/^mn/.test(p.file);let before=fs.readFileSync(full,'utf8');let note='';
      try{
        if(p.file.startsWith('ma88-')&&/<p class="han"><p class="han">/.test(before)){
          const fixed=before.replace(/<p class="han"><p class="han">(.*?)<\/p><\/p>/g,'<p class="han">$1</p>');
          if(textContent(fixed)!==textContent(before))throw new Error('markup fix đổi text');
          if(/<p class="han"><p/.test(fixed))throw new Error('còn lồng nhau');
          fs.writeFileSync(full,fixed,'utf8');before=fixed;note+='sửa 17 <p> lồng (text-content 100% trùng); '}
        if(!isMN)execFileSync('node',[path.join(__dirname,'build-db.js'),full],{stdio:'pipe'});
        const out=execFileSync('node',[path.join(__dirname,isMN?'pali.js':'hanviet.js'),full,'apply'],{maxBuffer:1<<26}).toString().trim().split('\n').pop();
        const log=JSON.parse(out);const after=fs.readFileSync(full,'utf8');
        log.stripIdentical=stripAdded(after)===before.replace(/\r/g,'');
        if(!log.stripIdentical)throw new Error('strip-check FAIL');
        if(log.countErr&&log.countErr.length)throw new Error('countErr '+log.countErr.length);
        if(after===before)throw new Error('không thêm gì');
        (B.logs=B.logs||[]).push(log);
        if(log.dbPending)S.tempChars=[...new Set([...S.tempChars,...Object.keys(log.dbPending)])].join('');
        sh(`git add "src/content/blog/${p.file}"`);sh(`git commit -q -m "${id}: ${p.file}"`);
        p.commit=sh('git rev-parse --short HEAD').trim();p.status='done';
        p.note=note+(isMN?`khối ${log.blocks}, bỏ ${log.skipped?log.skipped.length:0}, inline ${log.inline}`:`khối ${log.blocks}, inline ${log.inline}, tạm ${Object.keys(log.dbPending||{}).length}, □ ${Object.keys(log.unknown||{}).length}`);
      }catch(e){sh(`git checkout -- "src/content/blog/${p.file}"`);p.status='skipped';p.note=note+String(e.message).slice(0,150);S.skipFiles[p.file]=`${id}: ${p.note}`}
      p.at=now();save()}
    B.phase='fixtemp';save()}
  if(B.phase==='fixtemp'){sh(`git checkout ${id}`);
    const fl=fs.readdirSync(BLOG).filter(f=>/^(ma|sa)\d/.test(f)).map(f=>path.join(BLOG,f));
    const r=JSON.parse(execFileSync('node',[path.join(__dirname,'fixtemp.js'),S.tempChars,...fl],{maxBuffer:1<<26}).toString());
    B.fixed=r.filter(x=>x.changes.length).map(x=>({file:x.file,changes:x.changes.map(c=>c.c+':'+c.old+'→'+c.new).join(' ')}));
    if(B.fixed.length){sh('git add src/content/blog');sh(`git commit -q -m "${id}: thay âm tạm/□ bằng âm hvdic (${B.fixed.length} bài)"`)}
    B.phase='build';save()}
  if(B.phase==='build'){
    const mnL=(B.logs||[]).filter(l=>/^mn/.test(l.file)),maL=(B.logs||[]).filter(l=>!/^mn/.test(l.file));const d=id.replace('batch-','dot');
    fs.writeFileSync(path.join(P,`log-${d}-mn.json`),JSON.stringify(mnL,null,1),'utf8');fs.writeFileSync(path.join(P,`log-${d}-ma.json`),JSON.stringify(maL,null,1),'utf8');
    if(!B.ledgerDone){execFileSync('node',[path.join(__dirname,'ledger.js'),`Đợt ${d.slice(3)} (${id}, chạy liên tục)`,`log-${d}-mn.json`,`log-${d}-ma.json`]);B.ledgerDone=true}
    try{sh('npm run build',{timeout:1800000})}catch(e){return fail('build exit≠0: '+String(e.stdout||'').slice(-300))}
    B.phase='preview';save()}
  if(B.phase==='preview'){wrangler('preview-sample');sleep(15);const bad=[];
    const chk=[...B.posts.filter(p=>p.status==='done').map(p=>[p.file,/^mn/.test(p.file)?'pali-deva':'class="hanviet"']),...(B.fixed||[]).map(x=>[x.file,'class="hanviet"'])];
    for(const [f,mk] of chk){let r=curl(`${PREVIEW}/blog/${slug(f)}/`);if(code(r)!=='200'||!r.includes(mk)){sleep(20);r=curl(`${PREVIEW}/blog/${slug(f)}/`)}if(code(r)!=='200'||!r.includes(mk))bad.push(f+':'+code(r))}
    for(const x of B.fixed||[]){const r=curl(`${PREVIEW}/blog/${slug(x.file)}/`);const want=x.changes.split(' ').map(s=>s.split('→')[1]);if(!want.every(w=>r.toLowerCase().includes(w.toLowerCase())))bad.push(x.file+':fix-missing')}
    B.previewChecked=chk.length;if(bad.length)return fail('preview: '+bad.join(','));
    B.phase='merge';save()}
  if(B.phase==='merge'){syncTools();sh(`git checkout ${id}`);sh('git add tools/deva-hanviet');try{sh(`git commit -q -m "${id}: ledger/tools"`)}catch{}
    B.tag=`pre-${id}`;try{sh(`git tag ${B.tag} main`)}catch{}
    sh('git checkout main');sh(`git merge --no-ff -q -m "Merge ${id}: Devanagari/Han-Viet" ${id}`);B.merge=sh('git rev-parse --short HEAD').trim();
    try{sh('npm run build',{timeout:1800000})}catch(e){return fail('build main exit≠0')}
    B.phase='prod';save()}
  if(B.phase==='prod'){sh('git checkout main');
    try{wrangler('main')}catch(e){B.phase='rollback';save();return rollback('wrangler prod lỗi 2 lần')}
    B.phase='verify';save()}
  if(B.phase==='verify'){sleep(60);const done=B.posts.filter(p=>p.status==='done');
    const pick=[done.find(p=>/^mn/.test(p.file)),done.find(p=>!/^mn/.test(p.file)),done[done.length-1]].filter(Boolean);let bad=[];
    for(let t=0;t<5;t++){bad=[];for(const p of pick){const r=curl(`${PROD}/blog/${slug(p.file)}/`);if(code(r)!=='200'||!r.includes(/^mn/.test(p.file)?'pali-deva':'class="hanviet"'))bad.push(p.file+':'+code(r))}
      const nf=curl(`${PROD}/does-not-exist-${Date.now()}`);if(code(nf)!=='404')bad.push('404check:'+code(nf));if(!bad.length)break;sleep(45)}
    if(bad.length){B.phase='rollback';save();return rollback('verify prod: '+bad.join(','))}
    B.verified=now();B.phase='push';save()}
  if(B.phase==='push'){sh('git checkout main');sh('git push -q origin main',{timeout:300000});B.phase='done';B.result=`OK ${B.posts.filter(p=>p.status==='done').length} bài, fix ${(B.fixed||[]).length} bài`;B.finished=now();S.failStreak=0;
    S.openItems=openItems();S.openAt=now();const r=remaining();S.next=`đợt kế: ${r.mn.length} MN + ${r.ma.length} MA/SA còn lại (node scripts/cycle.js)`;
    // persist ledger into repo too (commit small; push next batch)
    save();console.log('BATCH OK',id,B.result);process.exit(0)}
  }catch(e){return fail(String(e.message||e).slice(0,300))}
  function rollback(why){try{sh('git checkout -f main');sh(`git reset --hard ${B.tag}`);sh('npm run build',{timeout:1800000});wrangler('main');B.result='ROLLBACK prod về '+B.tag+': '+why}catch(e){B.result='ROLLBACK LỖI ('+why+'): '+e.message;S.failStreak=2}
    B.phase='failed';S.failStreak++;S.next=S.failStreak>=2?'DỪNG — chờ Vũ (xem đợt lỗi)':'đợt kế';save();process.exit(1)}
}
main();
