// Load VRI Chaṭṭha Saṅgāyana MN XML (deva + romn), split into suttas, tokenize in parallel.
// Source: https://github.com/VipassanaTech/tipitaka-xml (deva/ & romn/ s0201m,s0202m,s0203m .mul.xml)
const fs=require('fs'),path=require('path');
const DATA=path.join(__dirname,'..','data');
const BOOKS=[['s0201m',1],['s0202m',51],['s0203m',101]];
function ensure(b,s){const f=path.join(DATA,`${b}.${s}.xml`);if(!fs.existsSync(f)){require('child_process').execSync(`curl.exe -sL -o "${f}" https://raw.githubusercontent.com/VipassanaTech/tipitaka-xml/main/${s}/${b}.mul.xml`)}const buf=fs.readFileSync(f);return buf[0]===0xff?buf.toString('utf16le'):buf.toString('utf8')}
const clean=t=>t.replace(/<note>.*?<\/note>/g,' ').replace(/<pb[^>]*\/>/g,'').replace(/<hi rend="paranum">.*?<\/hi>/g,' ').replace(/<hi rend="dot">.*?<\/hi>/g,' ').replace(/<[^>]+>/g,' ').trim().split(/\s+/).filter(Boolean);
function suttas(txt,isDeva){
  const lines=txt.split(/\r?\n/);const out=[];let cur=null;
  for(const l of lines){
    const sub=/rend="subhead"/.test(l)&&(isDeva?/सुत्त/.test(l):/sutt/i.test(l));
    if(sub){cur=[];out.push(cur)}
    if(cur&&/^<p /.test(l)&&!/rend="(chapter|title|book|nikaya)"/.test(l))cur.push(...clean(l));
  }
  return out;
}
const cache={};
function get(mn){
  for(let k=BOOKS.length-1;k>=0;k--){const [b,start]=BOOKS[k];if(mn>=start){
    if(!cache[b]){const r=suttas(ensure(b,'romn'),false),d=suttas(ensure(b,'deva'),true);cache[b]={r,d}}
    const {r,d}=cache[b];const i=mn-start;if(!r[i]||!d[i]||r[i].length!==d[i].length)return null;return {r:r[i],d:d[i],head:r[i].slice(0,3).join(' ')};}}
}
module.exports={get};
if(require.main===module){for(let k=1;k<=152;k++){const x=get(k);console.log(k,x?x.r.length+' '+x.head:'NULL')}}
