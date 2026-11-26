// List every Hán char in given posts whose reading is NOT from the reviewed manual tables (manual.txt/manual2.txt/EXTRA).
// node audit.js <post.md>...   -> prints "char reading source" lines; empty = all reviewed.
const fs=require('fs'),path=require('path');const DATA=path.join(__dirname,'..','data');
const man=new Map();for(const f of ['manual.txt','manual2.txt'])for(const e of fs.readFileSync(path.join(DATA,f),'utf8').split(/\s+/))if(e){const c=[...e][0];man.set(c,e.slice(c.length))}
const hv=fs.readFileSync(path.join(__dirname,'hanviet.js'),'utf8');const ex=hv.match(/const EXTRA='([^']*)'/)[1].split(' ');for(const e of ex){const c=[...e][0];if(!man.has(c))man.set(c,e.slice(c.length))}
const U=JSON.parse(fs.readFileSync(path.join(DATA,'unihan-vi.json'),'utf8'));
const seen=new Map();
for(const f of process.argv.slice(2)){const t=fs.readFileSync(f,'utf8');for(const m of t.matchAll(/class="han">([^<]*)</g))for(const c of m[1])if(/\p{Script=Han}/u.test(c)&&!man.has(c))seen.set(c,(U[c]||['□']).join('/'))}
for(const [c,r] of seen)console.log(c,r);console.error('unreviewed',seen.size);
