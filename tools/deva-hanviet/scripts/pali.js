// Add Devanagari (VRI) to an MN post: (1) <p class="pali-deva"> above each <p class="pali"> in .kinh blocks,
// (2) <span class="deva"> before inline *italic* Pāḷi terms in commentary. Only inserts.
// Usage: node pali.js <post.md> [apply]   -> prints JSON summary on last line
const fs=require('fs'),path=require('path');const {get}=require('./vri.js');
const F=process.argv[2],apply=process.argv[3]==='apply';
const mn=+path.basename(F).match(/^mn(\d+)-/)[1];const V=get(mn);
if(!V){console.log(JSON.stringify({file:F,error:'no VRI sutta'}));process.exit(0)}
const {r,d}=V;
const norm=w=>w.toLowerCase().replace(/ṁ/g,'ṃ').replace(/[^a-zāīūṅñṭḍṇḷṃ]/g,'');
const dnorm=w=>w.replace(/[^\u0900-\u097F]/g,'').replace(/[।॥]/g,'');
const IX=[],rn=[];r.forEach((x,i)=>{const v=norm(x);if(v){rn.push(v);IX.push(i)}});
let src=fs.readFileSync(F,'utf8');const log={file:path.basename(F),blocks:0,skipped:[],inline:0,vri:0,translit:0,translitWords:[]};
function ed(a,b){let p=Array(b.length+1).fill(0).map((_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
// ---- blocks
const re=/^<p class="pali">(.*)<\/p>$/gm;let m;const ins=[];
while((m=re.exec(src))){
  if(src.slice(Math.max(0,m.index-400),m.index).match(/<p class="pali-deva"[^\n]*\n$/))continue;
  const w=m[1].replace(/<[^>]+>/g,' ').split(/\s+/).map(norm).filter(Boolean);
  const K=Math.min(4,w.length);let best=null;
  for(let i=0;i<rn.length;i++){
    if(!w.slice(0,K).every((x,k)=>rn[i+k]===x))continue;
    for(let j=Math.max(i,i+w.length-K-15);j<=i+w.length-K+15;j++){
      if(!w.slice(-K).every((x,k)=>rn[j+k]===x))continue;
      const seg=rn.slice(i,j+K);const mism=ed(seg,w);
      // word-level edit distance: tolerate spelling variants / tiny VRI–SC differences only
      const ok=mism<=Math.max(2,Math.floor(w.length*0.06));
      if(ok&&(!best||mism<best.mism))best={i,e:j+K,mism};
    }
  }
  if(!best){log.skipped.push(m[1].slice(0,50));continue}
  const deva=d.slice(IX[best.i],IX[best.e-1]+1).join(' ').replace(/ +([,;।?!])/g,'$1');
  ins.push({idx:m.index,deva});log.blocks++;
}
for(const o of ins.reverse())src=src.slice(0,o.idx)+`<p class="pali-deva" lang="pi-Deva">${o.deva}</p>\n`+src.slice(o.idx);
// ---- inline
const LK=new Map();r.forEach((x,i)=>{const k=norm(x);if(k&&!LK.has(k))LK.set(k,dnorm(d[i]))});
const C={kh:'ख',gh:'घ',ch:'छ',jh:'झ',ṭh:'ठ',ḍh:'ढ',th:'थ',dh:'ध',ph:'फ',bh:'भ',k:'क',g:'ग',ṅ:'ङ',c:'च',j:'ज',ñ:'ञ',ṭ:'ट',ḍ:'ड',ṇ:'ण',t:'त',d:'द',n:'न',p:'प',b:'ब',m:'म',y:'य',r:'र',l:'ल',ḷ:'ळ',v:'व',s:'स',h:'ह'};
const VW={a:['अ',''],ā:['आ','ा'],i:['इ','ि'],ī:['ई','ी'],u:['उ','ु'],ū:['ऊ','ू'],e:['ए','े'],o:['ओ','ो']};
function tr(w){let o='',i=0,pc=false;while(i<w.length){const two=w.slice(i,i+2);const c=C[two]?two:(C[w[i]]?w[i]:null);
  if(c){if(pc)o+='्';o+=C[c];pc=true;i+=c.length;continue}
  if(VW[w[i]]){o+=pc?VW[w[i]][1]:VW[w[i]][0];pc=false;i++;continue}
  if(w[i]==='ṃ'){o+='ं';pc=false;i++;continue}
  if(pc)o+='्';pc=false;o+=w[i];i++}if(pc)o+='्';return o}
const EN=/\b(the|of|and|on|in|to|a|is|for|with|discourse|analysis|sutta|nikaya|majjhima)\b/i;
const SKT=/^(karma|dharma|nirvāṇa|bhikṣu|sūtra|ātman|brahman)|ṣ|ś|ṛ/i;
// common Pāḷi words without diacritics (allowed even if not in this sutta)
const WL=/^(kusala|akusala|sevitabba|thaddha|appesakkha|mahesakkha|appabhoga|sutta|vagga|bhikkhu|bhikkhave|dhamma|sangha|kamma|citta|sati|samatha|vipassana|sila|jhana|vedana|sanna|tanha|dukkha|anatta|anicca|nibbana|magga|phala|ariya|puthujjana|asava|kilesa|upadana|bhava|jati|lobha|dosa|moha)$/i;
const fmEnd=src.indexOf('\n---',4)+4;const lines=src.slice(fmEnd).split('\n');const TL=new Set();
for(let li=0;li<lines.length;li++){const l=lines[li];
  if(/^<p class=|^#|^<div|^<span class="kinh-cite"|^title:|^>\s*🔗/.test(l))continue;
  lines[li]=l.replace(/(?<![*\w])\*(?!\*)([^*\n]+?)\*(?!\*)/g,(all,t,off)=>{
    if(l.slice(Math.max(0,off-60),off).match(/class="deva"[^<]*<\/span> $/))return all;
    if(EN.test(t)||SKT.test(t))return all;
    const ws=t.replace(/["“”‘’]/g,'').split(/\s+/).filter(Boolean);
    const pali=ws.length&&ws.every(w=>/^[a-zāīūṅñṭḍṇḷṃṁ\-]+[,.;:!?]?$/i.test(w))&&ws.some(w=>LK.has(norm(w))||/[āīūṅñṭḍṇḷṃṁ]/.test(w)||WL.test(norm(w)));
    if(!pali)return all;
    // reject words containing Vietnamese-only letters (already excluded by regex) and capitalised English-like names w/o diacritics
    const out=ws.map(w=>w.split('-').map(p=>{const k=norm(p);if(!k)return p;const pu=(p.match(/[,.;:!?]$/)||[''])[0];
      if(LK.has(k)){log.vri++;return LK.get(k)+pu}log.translit++;TL.add(k);return tr(k)+pu}).join('-')).join(' ');
    log.inline++;return `<span class="deva" lang="pi-Deva">${out}</span> `+all;
  });
}
src=src.slice(0,fmEnd)+lines.join('\n');log.translitWords=[...TL];
if(apply)fs.writeFileSync(F,src,'utf8');
console.log(JSON.stringify(log));
