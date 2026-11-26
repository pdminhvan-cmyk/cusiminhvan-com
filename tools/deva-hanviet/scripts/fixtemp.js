// Replace temporary syllables (□, or recorded "tạm" chars now resolved by hvdic single reading) ONLY inside added parts.
// node fixtemp.js <tempChars> <file...>   (tempChars: string of chars whose old reading was temporary; □ always handled)
// Prints JSON {file, changes:[{c,old,new}]}. Verifies stripAdded(before)==stripAdded(after) and syllable count unchanged.
const fs=require('fs'),path=require('path');const db=require('./db');
const [,,tempChars,...files]=process.argv;const TEMP=new Set([...(tempChars||'')]);
const D=db.read();
const isHan=c=>/\p{Script=Han}/u.test(c);
const good=c=>{const e=D[c];return e&&e.chosen&&!e.pending&&e.source==='hvdic'&&e.hvdic&&e.hvdic.length===1?e.chosen:null};
function stripAdded(s){return s.replace(/\r/g,'')
  .replace(/^<p class="(pali-deva|hanviet)".*\n/gm,'').replace(/\n<p class="(pali-deva|hanviet)".*$/gm,'')
  .replace(/<span class="deva" lang="pi-Deva">[^<]*<\/span> /g,'').replace(/ <span class="hanviet-inline">\([^<]*\)<\/span>/g,'')}
const units=s=>[...s.replace(/［[^］]*］/g,'⦿')].filter(c=>isHan(c)||c==='⦿');
const SYL=/[^\s\-“”‘’.,:;?!()·…—]+/gu;
function fix(han,hv,changes){const cs=units(han);const ms=[...hv.matchAll(SYL)];if(ms.length!==cs.length)return hv;
  let out='',last=0;ms.forEach((m,i)=>{const c=cs[i];let rep=m[0];
    if(c!=='⦿'){const g=good(c);
      if(g&&(m[0]==='□'||(TEMP.has(c)&&m[0].toLowerCase()!==g))){
        const cap=m[0]==='□'?/(^|[.!?“‘"]\s*)$/.test(hv.slice(0,m.index)):/^\p{Lu}/u.test(m[0]);
        rep=cap?g[0].toUpperCase()+g.slice(1):g;if(rep!==m[0])changes.push({c,old:m[0],new:rep})}}
    out+=hv.slice(last,m.index)+rep;last=m.index+m[0].length});
  return out+hv.slice(last)}
const res=[];
for(const f of files){const raw=fs.readFileSync(f,'utf8');const CR=raw.includes('\r\n');const t=raw.replace(/\r\n/g,'\n');const changes=[];
  let n=t.replace(/^<p class="han">(.*)<\/p>\n<p class="hanviet"><strong>Phiên âm Hán-Việt:<\/strong> (.*)<\/p>$/gm,(a,h,v)=>`<p class="han">${h}</p>\n<p class="hanviet"><strong>Phiên âm Hán-Việt:</strong> ${fix(h,v,changes)}</p>`);
  n=n.replace(/<span class="han">([^<]*)<\/span> <span class="hanviet-inline">\(([^<]*)\)<\/span>/g,(a,h,v)=>`<span class="han">${h}</span> <span class="hanviet-inline">(${fix(h,v,changes)})</span>`);
  if(stripAdded(n)!==stripAdded(t)){console.error('STRIP MISMATCH',f);process.exit(2)}
  if(changes.length)fs.writeFileSync(f,CR?n.replace(/\n/g,'\r\n'):n,'utf8');res.push({file:path.basename(f),changes})}
console.log(JSON.stringify(res));
