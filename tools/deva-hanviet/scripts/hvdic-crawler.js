// Slow background crawler: looks up ONLY "hard" chars (db entries with `pending` and no hvdic data) on hvdic.thivien.net.
// 1 request every 45–60 s (random). Saves to hanviet-db.json after each char (lock + atomic). Log: data/crawler.log, status: data/crawler-status.json.
// Blocked page → sleep 6 h, retry once; still blocked → exit (Scheduled Task restarts later). Lockfile data/crawler.lock prevents 2 instances. Exits when nothing left.
const fs=require('fs'),path=require('path');const D=require('./db');const DATA=path.join(__dirname,'..','data');
const LOG=path.join(DATA,'crawler.log'),LK=path.join(DATA,'crawler.lock'),STATUS=path.join(DATA,'crawler-status.json');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const log=m=>fs.appendFileSync(LOG,new Date().toISOString()+' ['+process.pid+'] '+m+'\n','utf8');
const sleep=ms=>new Promise(z=>setTimeout(z,ms));
function alive(pid){try{process.kill(pid,0);return true}catch{return false}}
try{fs.writeFileSync(LK,String(process.pid),{flag:'wx'})}catch{const p=+fs.readFileSync(LK,'utf8');if(p&&alive(p)){process.exit(0)}fs.writeFileSync(LK,String(process.pid))}
const release=()=>{try{if(+fs.readFileSync(LK,'utf8')===process.pid)fs.unlinkSync(LK)}catch{}};
process.on('exit',release);for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>process.exit(0));
function parse(t){const i=t.indexOf('Âm Hán Việt:');if(i<0)return [];const seg=t.slice(i,t.indexOf('<br',i));return [...seg.matchAll(/hvres-goto-link[^>]*>([^<]+)</g)].map(m=>m[1].trim())}
const fixTone=s=>s.replace(/o([àáảãạ])(?!\p{L})/gu,(m,v)=>({'à':'ò','á':'ó','ả':'ỏ','ã':'õ','ạ':'ọ'}[v]+'a')).replace(/(?<![qQ])u([ỳýỷỹỵ])(?!\p{L})/gu,(m,v)=>({'ỳ':'ù','ý':'ú','ỷ':'ủ','ỹ':'ũ','ỵ':'ụ'}[v]+'y'));
const RANK=p=>/□|không có/.test(p)?0:/phân vân/.test(p)?1:/đa âm/.test(p)?2:3;
const todo=()=>{const db=D.read();return Object.keys(db).filter(c=>db[c].pending&&!db[c].hvdic&&!db[c].hvdicTried).sort((a,b)=>RANK(db[a].pending)-RANK(db[b].pending))};
const status=(o)=>{const t=STATUS+'.tmp';fs.writeFileSync(t,JSON.stringify(Object.assign({pid:process.pid,at:new Date().toISOString(),remaining:todo().length},o)),'utf8');fs.renameSync(t,STATUS)};
async function fetchChar(c){const r=await fetch('https://hvdic.thivien.net/whv/'+encodeURIComponent(c),{headers:{'User-Agent':UA},signal:AbortSignal.timeout(30000)});const t=await r.text();
  if(/bị từ chối/.test(t)||t.length<1000)return {blocked:true};return {r:parse(t).map(fixTone),status:r.status}}
(async()=>{log('start, remaining '+todo().length);let retried=false;
  for(;;){const list=todo();if(!list.length){log('done: nothing left');status({state:'done'});break}
    const c=list[0];let res;
    try{res=await fetchChar(c)}catch(e){log('ERR '+c+' '+e.message);status({state:'error',last:c});await sleep(5*60000);continue}
    if(res.blocked){log('BLOCKED at '+c+(retried?' again → exit':' → sleep 6h'));status({state:'blocked',last:c,blockedAt:new Date().toISOString()});
      if(retried)break;retried=true;await sleep(6*3600*1000);continue}
    retried=false;
    D.update(db=>{const e=db[c];if(!e)return;e.hvdicTried=new Date().toISOString().slice(0,10);
      if(res.r.length){e.hvdic=res.r;e.readings=[...new Set([...res.r,...(e.readings||[])])];
        if(e.source!=='manual'&&e.source!=='polyphone'){
          if(res.r.length===1){e.chosen=res.r[0];e.source='hvdic';delete e.pending}
          else{e.chosen=res.r.includes(e.chosen)?e.chosen:res.r[0];e.source='hvdic';e.pending='đa âm ngoài bảng (hvdic: '+res.r.join('/')+')'}}
        else delete e.pending}});
    log('OK '+c+' → '+(res.r.join('/')||'(không có)'));status({state:'running',last:c});
    await sleep(45000+Math.floor(Math.random()*15000))}
  process.exit(0)})();
