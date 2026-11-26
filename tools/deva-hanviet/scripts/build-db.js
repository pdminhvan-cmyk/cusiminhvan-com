// Build/refresh data/hanviet-db.json from: manual tables (đã kiểm tay) + polyphone-context.json + hvdic cache + Thiều Chửu (offline, CC0 via catusf/tudien) + Unihan/corpus.
// node build-db.js [post.md ...]  -> also adds every Hán char of those posts. Never overwrites hvdic data already in db.
// Priority for `chosen`: polyphone default > manual > hvdic(1 âm) > Thiều Chửu(1 âm) > old reading if within TC list > TC first (pending) > unihan (pending) > none (pending, □)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const DATA=path.join(__dirname,'..','data');const D=require('./db');
const tmp=path.join(DATA,'_dump.json');execFileSync('node',[path.join(__dirname,'hanviet.js'),'--dump',tmp]);
const {OLD_M,SRC}=JSON.parse(fs.readFileSync(tmp,'utf8'));fs.unlinkSync(tmp);
const PC=JSON.parse(fs.readFileSync(path.join(DATA,'polyphone-context.json'),'utf8'));
const HVC=fs.existsSync(path.join(DATA,'hvdic-cache.json'))?JSON.parse(fs.readFileSync(path.join(DATA,'hvdic-cache.json'),'utf8')):{};
const TC={};for(const l of fs.readFileSync(path.join(DATA,'thieuchuu.tab'),'utf8').split('\n')){const [c,rest]=l.split('\t');if(!c||!rest||[...c].length!==1)continue;TC[c]=rest.split('<br>')[0].split('|').map(s=>s.trim().toLowerCase()).filter(Boolean)}
const DOUBT=new Set([...'覆髂啤衹呰餟嫜掊呧陰易刺掣澆鍬膞臗婇綖渧豍軁鍱曒漬滓蔓撲埀拼頗鵄']);
const fixTone=s=>s.replace(/o([àáảãạ])(?!\p{L})/gu,(m,v)=>({'à':'ò','á':'ó','ả':'ỏ','ã':'õ','ạ':'ọ'}[v]+'a')).replace(/(?<![qQ])u([ỳýỷỹỵ])(?!\p{L})/gu,(m,v)=>({'ỳ':'ù','ý':'ú','ỷ':'ủ','ỹ':'ũ','ỵ':'ụ'}[v]+'y'));
const chars=new Set(Object.keys(HVC));for(const c in SRC)if(SRC[c]==='manual')chars.add(c);for(const c in PC)if(!c.startsWith('_'))chars.add(c);
for(const f of process.argv.slice(2)){for(const m of fs.readFileSync(f,'utf8').matchAll(/class="han">([^<]*)</g))for(const c of m[1])if(/\p{Script=Han}/u.test(c))chars.add(c)}
const stats=D.update(db=>{const st={};
  for(const c of chars){const e=db[c]||{};
    if(HVC[c]&&(HVC[c].r||[]).length&&!e.hvdic)e.hvdic=HVC[c].r.map(fixTone);
    if(TC[c])e.tc=TC[c].map(fixTone);
    const hv=e.hvdic,tc=e.tc,old=OLD_M[c]?fixTone(OLD_M[c]):null;
    e.readings=[...new Set([...(hv||[]),...(tc||[]),...(old?[old]:[])])];delete e.pending;
    if(PC[c]){e.chosen=PC[c].default;e.source='polyphone';e.contexts=PC[c].words||{}}
    else if(SRC[c]==='manual'&&old){e.chosen=old;e.source='manual'}
    else if(hv&&hv.length===1){e.chosen=hv[0];e.source='hvdic'}
    else if(tc&&tc.length===1){e.chosen=tc[0];e.source='thieuchuu'}
    else if(hv&&hv.length>1){e.chosen=hv.includes(old)?old:hv[0];e.source='hvdic';e.pending='đa âm ngoài bảng'}
    else if(tc&&tc.length>1){e.chosen=tc.includes(old)?old:tc[0];e.source='thieuchuu';e.pending='đa âm ngoài bảng'}
    else if(old){e.chosen=old;e.source='unihan';e.pending='chỉ có Unihan/corpus'}
    else{e.chosen=null;e.source='none';e.pending='không có trong nguồn nào (□)'}
    if(DOUBT.has(c)&&!e.hvdic)e.pending=e.pending||'phân vân';
    if(e.hvdic)e.pending=e.pending==='đa âm ngoài bảng'?e.pending:undefined; // hvdic already consulted
    if(!e.pending)delete e.pending;
    db[c]=e;st[e.source]=(st[e.source]||0)+1;if(e.pending)st.pending=(st.pending||0)+1}
  st.total=Object.keys(db).length;return st});
console.log(JSON.stringify(stats));
