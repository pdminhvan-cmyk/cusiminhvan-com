// Build hv-diff.md: per CHARACTER old reading vs new (hvdic / context table), count + 1 example; plus pending list for Vũ.
// node hvdiff.js <post.md>...
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const P=path.join(__dirname,'..');const tmp=path.join(P,'data','_dump.json');
execFileSync('node',[path.join(__dirname,'hanviet.js'),'--dump',tmp]);
const {OLD_M,M,PENDING}=JSON.parse(fs.readFileSync(tmp,'utf8'));fs.unlinkSync(tmp);
const HVC=JSON.parse(fs.readFileSync(path.join(P,'data','hvdic-cache.json'),'utf8'));
const PC=JSON.parse(fs.readFileSync(path.join(P,'data','polyphone-context.json'),'utf8'));
const cnt={},ex={};
for(const f of process.argv.slice(2)){const t=fs.readFileSync(f,'utf8');for(const m of t.matchAll(/class="han">([^<]*)</g)){const a=[...m[1]];a.forEach((c,i)=>{if(!/\p{Script=Han}/u.test(c))return;cnt[c]=(cnt[c]||0)+1;if(!ex[c])ex[c]=a.slice(Math.max(0,i-3),i+4).join('')+' ('+path.basename(f).split('-')[0]+')'})}}
const used=Object.keys(cnt);
const changed=used.filter(c=>OLD_M[c]!==M[c]&&M[c]).sort((a,b)=>cnt[b]-cnt[a]);
const pend=used.filter(c=>PENDING[c]).sort((a,b)=>cnt[b]-cnt[a]);
const ctx=used.filter(c=>PC[c]);
const nohv=used.filter(c=>!HVC[c]||!(HVC[c].r||[]).length);
let md=`# hv-diff — đối chiếu âm Hán-Việt với hvdic.thivien.net\n\nChữ đã dùng trong ${process.argv.length-2} bài A-hàm: **${used.length}**; đã tra hvdic: ${used.length-nohv.length}.\n\n`;
md+=`## 1. Âm đã sửa (chữ 1 âm theo hvdic, hoặc theo bảng ngữ cảnh) — ${changed.length} chữ\n\n| Chữ | Âm cũ | Âm mới | Số lần | Ví dụ | Căn cứ |\n|---|---|---|---|---|---|\n`;
for(const c of changed)md+=`| ${c} | ${OLD_M[c]||'□'} | ${M[c]} | ${cnt[c]} | ${ex[c]} | ${PC[c]?'bảng ngữ cảnh':'hvdic 1 âm'} |\n`;
md+=`\n## 2. Chữ đa âm NGOÀI bảng ngữ cảnh — giữ âm cũ, chờ Vũ quyết — ${pend.length} chữ\n\n| Chữ | Âm đang dùng | Các âm hvdic | Âm cũ có trong hvdic? | Số lần | Ví dụ |\n|---|---|---|---|---|---|\n`;
for(const c of pend)md+=`| ${c} | ${PENDING[c].old||'□'} | ${PENDING[c].hvdic.join(', ')} | ${PENDING[c].inList?'có':'**KHÔNG**'} | ${cnt[c]} | ${ex[c]} |\n`;
md+=`\n## 3. Chữ đa âm theo bảng ngữ cảnh (data/polyphone-context.json) — ${ctx.length} chữ\n\n${ctx.map(c=>`${c}=${PC[c].default}${PC[c].review?' (cần Vũ duyệt)':''} ×${cnt[c]}`).join(' · ')}\n`;
md+=`\n## 4. Không có trên hvdic / không tra được — ${nohv.length}\n\n${nohv.map(c=>`${c} (dùng: ${M[c]||'□'})`).join(', ')||'(không)'}\n`;
fs.writeFileSync(path.join(P,'hv-diff.md'),md,'utf8');
console.log(JSON.stringify({used:used.length,changed:changed.length,pending:pend.length,pendingNotInList:pend.filter(c=>!PENDING[c].inList).length,ctx:ctx.length,nohv:nohv.length,top:changed.slice(0,12).map(c=>`${c}:${OLD_M[c]}>${M[c]}×${cnt[c]}`)}));
