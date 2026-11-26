// Shared Hán-Việt DB (data/hanviet-db.json) with lockfile + atomic write. Used by build-db.js, hanviet.js, hvdic-crawler.js.
// Entry: {readings:[...], chosen:'..', source:'manual'|'polyphone'|'hvdic'|'thieuchuu'|'unihan'|'none', hvdic?:[...], tc?:[...], contexts?:{word:reading}, pending?:reason}
const fs=require('fs'),path=require('path');
const DATA=path.join(__dirname,'..','data');const DB=path.join(DATA,'hanviet-db.json');const LOCK=DB+'.lock';
const sleep=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
function lock(timeoutMs=60000){const t0=Date.now();
  for(;;){try{fs.writeFileSync(LOCK,String(process.pid),{flag:'wx'});return}catch(e){
    if(e.code!=='EEXIST')throw e;
    try{const st=fs.statSync(LOCK);if(Date.now()-st.mtimeMs>120000)fs.unlinkSync(LOCK)}catch{} // stale lock
    if(Date.now()-t0>timeoutMs)throw new Error('DB lock timeout');sleep(200)}}}
function unlock(){try{fs.unlinkSync(LOCK)}catch{}}
function read(){return fs.existsSync(DB)?JSON.parse(fs.readFileSync(DB,'utf8')):{}}
function writeAtomic(db){const tmp=DB+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,JSON.stringify(db,null,0).replace(/\},"/g,'},\n"'),'utf8');fs.renameSync(tmp,DB)}
// read-modify-write under lock (fn mutates db)
function update(fn){lock();try{const db=read();const r=fn(db);writeAtomic(db);return r}finally{unlock()}}
module.exports={DB,read,update,lock,unlock,writeAtomic};
