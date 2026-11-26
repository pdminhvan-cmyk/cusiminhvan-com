// Unit test: parser must return ONLY "Âm Hán Việt" (never "Âm Nôm"). Exit 1 on failure.
const {get}=require('./hvdic.js');
const T={'死':'tử','眼':'nhãn','不':'bất','頗':'phả','割':'cát','是':'thị'}; // 頗 Nôm "phở", 割 Nôm "cắt"
(async()=>{let bad=0;for(const [c,exp] of Object.entries(T)){const r=(await get(c)).r;const ok=r.includes(exp)&&!r.includes('phở')&&!r.includes('cắt');console.log(c,JSON.stringify(r),ok?'OK':'FAIL');if(!ok)bad++}process.exit(bad?1:0)})();
