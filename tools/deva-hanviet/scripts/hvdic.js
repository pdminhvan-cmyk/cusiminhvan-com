// Fetch Hán-Việt readings from hvdic.thivien.net (standard source chosen by Vũ). No browser: plain HTTP GET,
// parse only the "Âm Hán Việt:" line, cache in data/hvdic-cache.json, ≥1.1 s between requests.
// node hvdic.js <post.md>...   (collects every Hán char in class="han" text of those posts + manual tables)
const fs=require('fs'),path=require('path');const DATA=path.join(__dirname,'..','data');const CF=path.join(DATA,'hvdic-cache.json');
const cache=fs.existsSync(CF)?JSON.parse(fs.readFileSync(CF,'utf8')):{};
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
function parse(t){const i=t.indexOf('Âm Hán Việt:');if(i<0)return [];const seg=t.slice(i,t.indexOf('<br',i));return [...seg.matchAll(/hvres-goto-link[^>]*>([^<]+)</g)].map(m=>m[1].trim())}
async function get(c){if(cache[c])return cache[c];
  const r=await fetch('https://hvdic.thivien.net/whv/'+encodeURIComponent(c),{headers:{'User-Agent':UA}});const t=await r.text();
  // site blocks bursts ("truy cập của bạn đã bị từ chối"): never cache, abort the run — do not retry aggressively
  if(/bị từ chối/.test(t)||t.length<1000){const e=new Error('BLOCKED');e.blocked=true;throw e}
  cache[c]={r:parse(t),status:r.status};fs.writeFileSync(CF,JSON.stringify(cache),'utf8');await new Promise(z=>setTimeout(z,1100));return cache[c]}
module.exports={get,cache};
if(require.main===module)(async()=>{
  const S=new Set();for(const f of process.argv.slice(2)){const t=fs.readFileSync(f,'utf8');for(const m of t.matchAll(/class="han">([^<]*)</g))for(const c of m[1])if(/\p{Script=Han}/u.test(c))S.add(c)}
  for(const f of ['manual.txt','manual2.txt'])for(const e of fs.readFileSync(path.join(DATA,f),'utf8').split(/\s+/))if(e)S.add([...e][0]);
  const todo=[...S].filter(c=>!cache[c]);console.log('chars',S.size,'to fetch',todo.length);
  const gap=+(process.env.GAP_MS||1100);let n=0;
  for(const c of todo){try{await get(c);await new Promise(z=>setTimeout(z,Math.max(0,gap-1100)))}catch(e){console.log('ERR',c,e.message);if(e.blocked){console.log('STOP: blocked after',n);process.exit(2)}await new Promise(z=>setTimeout(z,5000))}if(++n%50===0)console.log(n)}
  fs.writeFileSync(path.join(DATA,'hvdic-chars.txt'),[...S].join(''),'utf8');console.log('done',Object.keys(cache).length);
})();
