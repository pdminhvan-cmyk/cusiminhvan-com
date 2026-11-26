// Debug why a pali paragraph fails to align: node debug.js <post> <substring>
const fs=require('fs'),path=require('path');const {get}=require('./vri.js');
const F=process.argv[2],q=process.argv[3];const mn=+path.basename(F).match(/^mn(\d+)-/)[1];const {r}=get(mn);
const norm=w=>w.toLowerCase().replace(/ṁ/g,'ṃ').replace(/[^a-zāīūṅñṭḍṇḷṃ]/g,'');
const rn=r.map(norm).filter(Boolean);
const line=fs.readFileSync(F,'utf8').split('\n').find(l=>l.startsWith('<p class="pali">')&&l.includes(q));
const w=line.replace(/<[^>]+>/g,' ').split(/\s+/).map(norm).filter(Boolean);
const s=rn.findIndex((x,i)=>w.slice(0,3).every((y,k)=>rn[i+k]===y));
console.log('len',w.length,'start',s);
let i=s,j=0;const out=[];while(j<w.length&&out.length<12){if(rn[i]===w[j]){i++;j++;continue}out.push(`L[${j}]=${w.slice(j,j+4).join(' ')} | R=${rn.slice(i,i+4).join(' ')}`);// resync
  let f=false;for(let a=0;a<8&&!f;a++)for(let b=0;b<8&&!f;b++)if(w[j+a]===rn[i+b]&&w[j+a+1]===rn[i+b+1]){j+=a;i+=b;f=true}if(!f){j++;i++}}
console.log(out.join('\n'));
