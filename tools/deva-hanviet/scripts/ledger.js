// Append a batch section to ledger.md from log files. node ledger.js <batchTitle> <log1.json> [log2.json]
const fs=require('fs'),path=require('path');const P=path.join(__dirname,'..');
const [,,title,...logs]=process.argv;const L=[].concat(...logs.map(f=>JSON.parse(fs.readFileSync(path.join(P,f),'utf8'))));
let md=`\n## ${title}\n\n| Bài | Khối thêm | Khối bỏ qua | Inline thêm | Strip=main |\n|---|---|---|---|---|\n`;
const skips=[],doubt={},unk={},poly={};
for(const l of L){md+=`| ${l.file} | ${l.blocks} | ${l.skipped?l.skipped.length:0} | ${l.inline} | ${l.stripIdentical?'✔':'✘'} |\n`;
  (l.skipped||[]).forEach(s=>skips.push(`- ${l.file}: «${s}…» — không căn khớp chắc chắn với VRI (lệch >6% từ hoặc mốc đầu/cuối không khớp)`));
  Object.assign(doubt,l.doubt||{});for(const k in l.unknown||{})unk[k]=(unk[k]||0)+l.unknown[k];for(const k in l.poly||{})poly[k]=(poly[k]||0)+l.poly[k];}
md+=`\n### Đoạn Pāḷi bỏ qua (${skips.length})\n${skips.join('\n')||'- (không)'}\n`;
md+=`\n### Chữ Hán phân vân (đã phiên tạm)\n${Object.entries(doubt).map(([k,v])=>`${k}=${v}`).join(', ')||'(không)'}\n`;
md+=`\n### Chữ không có trong từ điển (đánh dấu □ trong phiên âm)\n${Object.entries(unk).map(([k,v])=>`${k} ×${v}`).join(', ')||'(không)'}\n`;
md+=`\n### Chữ đa âm dùng âm mặc định (ngoài quy tắc từ ghép) — số lần\n${Object.entries(poly).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}×${v}`).join(' ')}\n`;
fs.appendFileSync(path.join(P,'ledger.md'),md,'utf8');console.log('ok',L.length);
