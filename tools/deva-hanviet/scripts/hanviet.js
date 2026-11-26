// Add Hán-Việt phiên âm to an MA/SA post. Only inserts:
//  (1) <p class="hanviet"><strong>Phiên âm Hán-Việt:</strong> …</p> under each <p class="han"> paragraph
//  (2) <span class="hanviet-inline">(…)</span> after inline <span class="han">…</span> lacking an adjacent reading
// Dictionary priority: data/manual.txt (reviewed) > WORDS (context rules) > corpus-hanviet.json > Unihan kVietnamese.
// Usage: node hanviet.js <post.md> [apply] -> JSON log on last line
const fs=require('fs'),path=require('path');const DATA=path.join(__dirname,'..','data');
const F=process.argv[2],apply=process.argv[3]==='apply';
const M={};
const U=JSON.parse(fs.readFileSync(path.join(DATA,'unihan-vi.json'),'utf8'));for(const k in U)M[k]=U[k][0];
const CJ=JSON.parse(fs.readFileSync(path.join(DATA,'corpus-hanviet.json'),'utf8')).map||{};for(const k in CJ)if(typeof CJ[k]==='string')M[k]=CJ[k].toLowerCase();
const SRC={};for(const k in M)SRC[k]='unihan';for(const k in CJ)SRC[k]='corpus';
for(const f of ['manual2.txt','manual.txt'])for(const e of fs.readFileSync(path.join(DATA,f),'utf8').split(/\s+/))if(e){const c=[...e][0];M[c]=e.slice(c.length);SRC[c]='manual'}
// chars with uncertain reading (rare / variant) -> listed in ledger
const DOUBT=new Set([...'覆髂啤衹呰餟嫜掊呧陰易刺掣澆鍬膞臗婇綖渧豍軁鍱曒漬滓蔓撲埀拼頗鵄']);
const EXTRA='經kinh 根căn 品phẩm 僧tăng 伽già 第đệ 九cửu 竟cánh 千thiên 百bách 十thập 字tự 行hành 樂lạc 數số 說thuyết 重trọng 長trường 降hàng 更cánh 便tiện 調điều 傳truyền 度độ 著trước 那na 若nhược 見kiến 量lượng 間gian 處xứ 少thiểu 好hảo 難nan 種chủng 當đương 觀quán 要yếu 會hội 將tương 宿túc 稱xưng 施thí 識thức 藏tạng 解giải 乘thừa 分phân 中trung 從tùng 應ưng 相tương 惡ác 復phục 令lệnh 正chính 王vương 阿a 迦ca 婆bà 毘tỳ 祇kỳ 尼ni 陀đà 舍xá 利lợi 弗phất 目mục 犍kiền 連liên 羅la 漢hán 識thức 覺giác 思tư 惟duy 想tưởng 受thọ 色sắc 苦khổ 集tập 滅diệt 道đạo 樹thụ 衛vệ 拘câu 薩tát 奈nại 曼mạn 耶da 提đề 給cấp 鹿lộc 野dã 苑uyển 竹trúc 精tinh 舍xá 摩ma 揭kiệt 頻tần 鞞bệ 娑sa 闍xà 梨lê 槃bàn 涅niết 般bát 叉xoa 優ưu 陀đà 夷di 跋bạt 難nan 栴chiên 檀đàn 鳩cưu 呵ha 遮già 蓋cái 斯tư 匿nặc 那na 僑kiều 憍kiều 曇đàm 瞿cù 闡xiển 騫khiên 茶trà 盧lô 毗tỳ 漏lậu 盡tận 墮đọa 隱ổn 命mạng 數sổ'.split(' ');
for(const e of EXTRA){const c=[...e][0];SRC[c]='manual';if(!(c in M)||/^(行|樂|數|說|重|長|降|更|便|調|傳|度|著|那|若|見|量|間|處|少|好|難|種|當|觀|要|會|將|宿|稱|施|識|藏|解|乘|分|中|從|應|相|惡|復|令|正|墮|隱|命)$/.test(c))M[c]=e.slice(c.length)}
M['數']='số';
const WORDS={'相應':'tương ưng','應當':'ưng đương','長者':'trưởng giả','長老':'trưởng lão','增長':'tăng trưởng','長養':'trưởng dưỡng','音樂':'âm nhạc','伎樂':'kỹ nhạc','數數':'sác sác','數往':'sác vãng','結加趺':'kết già phu','結跏趺':'kết già phu','袈裟':'ca sa','寶藏':'bảo tàng','藏處':'tàng xứ','給孤獨':'Cấp Cô Độc','舍梨子':'Xá-lê Tử','舍利弗':'Xá-lợi-phất','大目犍連':'Đại Mục-kiền-liên','目犍連':'Mục-kiền-liên','目揵連':'Mục-kiền-liên','尊者':'tôn giả','拘薩羅':'Câu-tát-la','婆羅門':'Bà-la-môn','剎利':'Sát-lợi','須達多':'Tu-đạt-đa','迦葉':'Ca-diếp','羅睺羅':'La-hầu-la','羅云':'La-vân','尼揵':'Ni-kiền','波斯匿':'Ba-tư-nặc','竹林':'Trúc Lâm','迦蘭哆':'Ca-lan-đa','摩竭陀':'Ma-kiệt-đà','跋耆':'Bạt-kỳ','毘舍離':'Tỳ-xá-ly','鞞舍離':'Tỳ-xá-ly','釋迦':'Thích-ca','迦維羅衛':'Ca-duy-la-vệ','拘尸那':'Câu-thi-na','婆雞帝':'Bà-kê-đế','滿慈子':'Mãn Từ Tử','毘舍佉':'Tỳ-xá-khư','鹿子母':'Lộc Tử Mẫu','天帝釋':'Thiên Đế Thích','帝釋':'Đế Thích','閻王':'Diêm vương','陀然':'Đà-nhiên','拘絺羅':'Câu-hi-la','優陀夷':'Ưu-đà-di','阿那律':'A-na-luật','難陀':'Nan-đà','迦旃延':'Ca-chiên-diên','須菩提':'Tu-bồ-đề','菩薩':'Bồ-tát','羅漢':'La-hán','阿羅漢':'A-la-hán','須陀洹':'Tu-đà-hoàn','斯陀含':'Tư-đà-hàm','阿那含':'A-na-hàm','涅槃':'Niết-bàn','般涅槃':'Bát-niết-bàn','閻浮':'Diêm-phù','須彌':'Tu-di','夜叉':'Dạ-xoa','乾闥婆':'Càn-thát-bà','阿修羅':'A-tu-la','祇樹':'Kỳ Thụ','祇洹':'Kỳ-hoàn','孤獨':'cô độc','梵天':'Phạm Thiên','諸尊':'chư tôn','般若':'bát nhã','端正':'đoan chính','安隱':'an ổn','憎惡':'tăng ố','厭惡':'yếm ố','好惡':'hiếu ố','愛樂':'ái lạc','喜樂':'hỷ lạc','樂說':'nhạo thuyết','說法':'thuyết pháp','色相':'sắc tướng','相好':'tướng hảo','三十二相':'tam thập nhị tướng','行者':'hành giả','行禪':'hành thiền','正行':'chính hạnh','德行':'đức hạnh','梵行':'phạm hạnh','苦行':'khổ hạnh','善行':'thiện hạnh','惡行':'ác hành','重擔':'trọng đảm','復次':'phục thứ','更樂':'cánh lạc','降伏':'hàng phục','調伏':'điều phục','度脫':'độ thoát','解脫':'giải thoát','分別':'phân biệt','中間':'trung gian','難陀':'Nan-đà','阿難':'A-nan','舍利子':'Xá-lợi Tử','數息':'sổ tức','上座':'thượng tọa','供養':'cúng dường','養':'dưỡng','女人':'nữ nhân','涅槃':'Niết-bàn','如來':'Như Lai','世尊':'Thế Tôn','善逝':'Thiện Thệ','沙門':'Sa-môn','梵志':'Phạm chí','比丘':'Tỳ-kheo','比丘尼':'Tỳ-kheo-ni','優婆塞':'Ưu-bà-tắc','優婆夷':'Ưu-bà-di','舍衛':'Xá-vệ','王舍城':'Vương Xá thành','瞿曇':'Cù-đàm','我為':'ngã vị','為汝':'vị nhữ','為我':'vị ngã','為他':'vị tha','為彼':'vị bỉ','為說':'vị thuyết','而為說法':'nhi vị thuyết pháp'};
// polyphonic chars: default reading used outside WORDS -> logged as "phân vân"
// ---- hvdic layer (standard source, Vũ 2026-11-25): single-reading chars -> hvdic; polyphones -> polyphone-context.json only
const OLD_M=Object.assign({},M);
const HVC=fs.existsSync(path.join(DATA,'hvdic-cache.json'))?JSON.parse(fs.readFileSync(path.join(DATA,'hvdic-cache.json'),'utf8')):{};
const PC=JSON.parse(fs.readFileSync(path.join(DATA,'polyphone-context.json'),'utf8'));
const PENDING={};// polyphones not in context table: keep previous reading, list for Vũ
const fixTone=s=>s.replace(/o([àáảãạ])(?!\p{L})/gu,(m,v)=>({'à':'ò','á':'ó','ả':'ỏ','ã':'õ','ạ':'ọ'}[v]+'a')).replace(/(?<![qQ])u([ỳýỷỹỵ])(?!\p{L})/gu,(m,v)=>({'ỳ':'ù','ý':'ú','ỷ':'ủ','ỹ':'ũ','ỵ':'ụ'}[v]+'y'));
const PROPER=new Set(Object.keys(WORDS).filter(k=>/[A-ZĐ]/.test(WORDS[k][0])||WORDS[k].includes('-')));
for(const c in HVC){const r=(HVC[c].r||[]).map(fixTone);if(!r.length)continue;
  if(PC[c]){M[c]=PC[c].default;continue}
  if(r.length===1){M[c]=r[0];continue}
  PENDING[c]={old:M[c],hvdic:r,inList:r.includes(M[c])};}
for(const c in PC){if(c.startsWith('_'))continue;for(const [w,v] of Object.entries(PC[c].words||{}))if(!PROPER.has(w))WORDS[w]=v}
// fail-fast: refuse to apply with a partial hvdic cache (half-migrated readings)
if(process.argv[2]==='--dump'){fs.writeFileSync(process.argv[3],JSON.stringify({OLD_M,M,PENDING,SRC,WORDS}),'utf8');process.exit(0)}
// ---- DB layer (Vũ 2026-11-25 23:17): data/hanviet-db.json (manual > polyphone > hvdic > Thiều Chửu) is the reading source.
const HDB=require('./db').read();const DBPEND={};
for(const c in HDB){const e=HDB[c];if(e.chosen)M[c]=e.chosen;if(e.pending)DBPEND[c]=e.pending}
// fail-fast: every Hán char of the post must be in the DB (run build-db.js <post> first)
{const t=fs.readFileSync(process.argv[2],'utf8');const miss=new Set();for(const m of t.matchAll(/class="han">([^<]*)</g))for(const c of m[1])if(/\p{Script=Han}/u.test(c)&&!HDB[c])miss.add(c);if(miss.size){console.error('HANVIET DB INCOMPLETE: '+miss.size+' chars missing — run scripts/build-db.js <post> first');process.exit(3)}}
const POLY=new Set([...'行樂數說重長降更便調傳度著那若見量間處少好難種當觀要會將宿稱施識藏解乘分從應相惡復為齊差屬和易參覆率']);
const P={'：':':','，':',','。':'.','、':',','「':'“','」':'”','『':'‘','』':'’','？':'?','！':'!','；':';','（':'(','）':')','・':' ·','…':'…','—':'—','《':'“','》':'”','〔':'(','〕':')'};
const OPEN=new Set(['“','‘','(']);
const isHan=c=>/\p{Script=Han}/u.test(c);
// proper-name / casing map harvested from the post's own Vietnamese text
let src=fs.readFileSync(F,'utf8');const fmEnd=src.indexOf('\n---',4)+4;
const body=src.slice(fmEnd).split('\n').filter(l=>!/^<p class="(han|hanviet)"/.test(l)).join('\n').replace(/<[^>]+>/g,' ').replace(/\]\([^)]*\)/g,' ').replace(/[*_\[\]]/g,' ');
const NAME=new Map(),CAPS=new Map();
{const re=/[\p{L}]+(?:-[\p{L}]+)*/gu;const toks=[];let m;while((m=re.exec(body)))toks.push({w:m[0],i:m.index});
 for(let a=0;a<toks.length;a++){let syl=[],forms=[];for(let b=a;b<Math.min(a+4,toks.length);b++){
   if(b>a&&!/^\s+$/.test(body.slice(toks[b-1].i+toks[b-1].w.length,toks[b].i)))break;
   forms.push(toks[b].w);const s=toks[b].w.split('-');syl.push(...s);if(syl.length>7)break;
   const form=forms.join(' ');const cap=forms.filter(f=>/^\p{Lu}/u.test(f)).length;
   const pre=body.slice(Math.max(0,toks[a].i-3),toks[a].i);const sentStart=/(^|[.!?:“"\n]\s*)$/.test(pre)||toks[a].i===0;
   const hy=forms.some(f=>f.includes('-'));
   // only hyphenated forms (Xá-vệ, Tỳ-kheo) or multi-word all-capitalised names (Thế Tôn, Anh Vũ)
   const allCap=cap===forms.length&&forms.length>=2;
   if(!(hy||allCap))continue;
   if(sentStart&&!hy&&forms.length<2)continue;
   const key=syl.join(' ').toLowerCase().normalize('NFC');
   if(hy){if(!NAME.has(key))NAME.set(key,form)}else{CAPS.set(key,(CAPS.get(key)||{f:form,n:0}));CAPS.get(key).n++}}}
 // multi-word capitalised names: accept only if seen ≥2× capitalised and never in lower case in the post
 const low=body.toLowerCase().replace(/\s+/g,' ');
 for(const [k,v] of CAPS){if(NAME.has(k)||v.n<2)continue;const re=new RegExp('(^|[^\\p{L}])'+k.replace(/ /g,' ')+'(?![\\p{L}])','gu');let lowerSeen=false;let mm;const B=body.replace(/\s+/g,' ');
   const re2=new RegExp('(?<![\\p{L}])'+v.f.split(' ').map(w=>w.toLowerCase()).join(' ')+'(?![\\p{L}])','gu');for(const x of B.matchAll(re2)){const pre=B.slice(Math.max(0,x.index-3),x.index);if(!/(^|[.!?:“"]\s*)$/.test(pre))lowerSeen=true}
   if(!lowerSeen)NAME.set(k,v.f)}}
const log={file:path.basename(F),blocks:0,inline:0,inlineSkipped:0,unknown:{},poly:{},auto:{},doubt:{},dbPending:{},countErr:[]};
function hv(s){
  s=s.replace(/［[^］]*］/g,'⦿');
  const toks=[];let i=0;const arr=[...s];
  while(i<arr.length){const c=arr[i];
    if(P[c]){toks.push({p:P[c]});i++;continue}
    if(c==='⦿'){toks.push({w:['□']});log.unknown['［composite］']=(log.unknown['［composite］']||0)+1;i++;continue}
    if(!isHan(c)){if(/\s/.test(c)){i++;continue}toks.push({p:c});i++;continue}
    // longest WORDS match
    let hit=null;for(let n=Math.min(6,arr.length-i);n>=2;n--){const k=arr.slice(i,i+n).join('');if(WORDS[k]){hit=[k,n];break}}
    if(hit){toks.push({w:WORDS[hit[0]].split(/[ ]/),fixed:/[A-ZĐ]/.test(WORDS[hit[0]][0])||WORDS[hit[0]].includes('-')});i+=hit[1];continue}
    if(c==='為'){toks.push({w:[/[我汝說他彼]/.test(arr[i+1]||'')?'vị':'vi']});log.poly['為']=(log.poly['為']||0)+1;i++;continue}
    let r=M[c];if(!r){r='□';log.unknown[c]=(log.unknown[c]||0)+1}
    else if(POLY.has(c))log.poly[c]=(log.poly[c]||0)+1;
    if(r!=='□'&&SRC[c]!=='manual')log.auto[c]=r;
    if(DOUBT.has(c))log.doubt[c]=r;
    if(DBPEND[c])log.dbPending[c]=r+' ('+DBPEND[c]+')';
    toks.push({w:[r],han:c});i++;
  }
  // merge consecutive syllable tokens into runs, then apply name casing (longest n-gram from post text)
  const out=[];let run=[];
  const flush=()=>{let k=0;while(k<run.length){let done=false;
      for(let n=Math.min(7,run.length-k);n>=2;n--){const key=run.slice(k,k+n).join(' ').toLowerCase();if(NAME.has(key)){out.push({w:NAME.get(key)});k+=n;done=true;break}}
      if(!done){out.push({w:run[k]});k++}}run=[]};
  for(const t of toks){if(t.w){if(t.fixed){flush();out.push({w:t.w.join(' '),fixed:true})}else run.push(...t.w)}else{flush();out.push(t)}}
  flush();
  let o='',cap=true,sp=false;
  for(const t of out){
    if(t.p){if(OPEN.has(t.p)){o+=(sp?' ':'')+t.p;sp=false;if(t.p!=='(')cap=true}else{o+=t.p;sp=true;if('.?!'.includes(t.p))cap=true}}
    else{let w=t.w;if(cap)w=w[0].toUpperCase()+w.slice(1);cap=false;o+=(sp?' ':'')+w;sp=true}
  }
  // old-style tone placement -> site style (hòa, thủy, tọa)
  return o.replace(/o([àáảãạ])(?!\p{L})/gu,(m,v)=>({'à':'ò','á':'ó','ả':'ỏ','ã':'õ','ạ':'ọ'}[v]+'a')).replace(/(?<![qQ])u([ỳýỷỹỵ])(?!\p{L})/gu,(m,v)=>({'ỳ':'ù','ý':'ú','ỷ':'ủ','ỹ':'ũ','ỵ':'ụ'}[v]+'y')).replace(/O([àáảãạ])(?!\p{L})/gu,(m,v)=>({'à':'Ò','á':'Ó','ả':'Ỏ','ã':'Õ','ạ':'Ọ'}[v]+'a'));
}
const syl=o=>o.replace(/[“”‘’.,:;?!()·…—]/g,' ').split(/[\s-]+/).filter(Boolean).length;
const hanCount=s=>[...s.replace(/［[^］]*］/g,'⦿')].filter(c=>isHan(c)||c==='⦿').length;
// (1) blocks
const re=/^<p class="han">(.*)<\/p>$/gm;let m;const ins=[];
while((m=re.exec(src))){
  if(src.slice(m.index+m[0].length,m.index+m[0].length+25).startsWith('\n<p class="hanviet"'))continue;
  const out=hv(m[1]);if(syl(out)!==hanCount(m[1]))log.countErr.push(m[1].slice(0,20));
  ins.push({at:m.index+m[0].length,out});log.blocks++;
}
for(const o of ins.reverse())src=src.slice(0,o.at)+`\n<p class="hanviet"><strong>Phiên âm Hán-Việt:</strong> ${o.out}</p>`+src.slice(o.at);
// (2) inline
const strip=s=>s.replace(/<[^>]+>/g,' ').replace(/[*_\[\]()"“”.,:;!?·]/g,' ').replace(/-/g,' ').toLowerCase().normalize('NFC').replace(/\s+/g,' ');
const fm2=src.indexOf('\n---',4)+4;const lines=src.slice(fm2).split('\n');
for(let li=0;li<lines.length;li++){const l=lines[li];
  if(/^<p class="(han|hanviet)"|^#/.test(l))continue;
  lines[li]=l.replace(/<span class="han">([^<]*)<\/span>(?! <span class="hanviet-inline">)/g,(all,h,off)=>{
    if(!/\p{Script=Han}/u.test(h))return all;
    let out=hv(h).replace(/[.]$/,'');
    const first=out.split(/[ ,]/)[0];
    // lower-case first letter unless it comes from a proper-name form
    const key=out.split(/[ ,.!?:;]/)[0];
    if(!/-/.test(key)&&![...NAME.values()].some(v=>out.startsWith(v)&&/^\p{Lu}/u.test(v)))out=out[0].toLowerCase()+out.slice(1);
    if(syl(out)!==hanCount(h))log.countErr.push(h.slice(0,20));
    const ctx=strip(l.slice(Math.max(0,off-100),off)+' '+l.slice(off+all.length,off+all.length+100));
    const k=strip(out).trim();
    if(k&&ctx.includes(k)){log.inlineSkipped++;return all}
    log.inline++;return all+` <span class="hanviet-inline">(${out})</span>`;
  });
}
src=src.slice(0,fm2)+lines.join('\n');
if(apply)fs.writeFileSync(F,src,'utf8');
console.log(JSON.stringify(log));
