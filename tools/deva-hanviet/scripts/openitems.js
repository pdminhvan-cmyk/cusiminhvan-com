// List temporary syllables in added parts of given posts: □ or chars whose DB entry is still pending/null.
// node openitems.js <file...>  -> JSON [{file, box:{c:n}, temp:{c:'reading (reason)'}}]
const fs=require('fs'),path=require('path');const D=require('./db').read();
const isHan=c=>/\p{Script=Han}/u.test(c);
const units=s=>[...s.replace(/［[^］]*］/g,'⦿')].filter(c=>isHan(c)||c==='⦿');
const SYL=/[^\s\-“”‘’.,:;?!()·…—]+/gu;
const out=[];
for(const f of process.argv.slice(2)){const t=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');const box={},temp={};
  const al=(h,v)=>{const cs=units(h);const ms=[...v.matchAll(SYL)].map(m=>m[0]);if(ms.length!==cs.length)return;
    cs.forEach((c,i)=>{if(ms[i]==='□')box[c==='⦿'?'［composite］':c]=(box[c]||0)+1;else if(c!=='⦿'){const e=D[c];if(e&&(e.pending||!e.chosen))temp[c]=ms[i].toLowerCase()+' ('+(e.pending||'?').slice(0,40)+')'}})};
  for(const m of t.matchAll(/^<p class="han">(.*)<\/p>\n<p class="hanviet"><strong>Phiên âm Hán-Việt:<\/strong> (.*)<\/p>$/gm))al(m[1],m[2]);
  for(const m of t.matchAll(/<span class="han">([^<]*)<\/span> <span class="hanviet-inline">\(([^<]*)\)<\/span>/g))al(m[1],m[2]);
  if(Object.keys(box).length||Object.keys(temp).length)out.push({file:path.basename(f),box,temp})}
console.log(JSON.stringify(out));
