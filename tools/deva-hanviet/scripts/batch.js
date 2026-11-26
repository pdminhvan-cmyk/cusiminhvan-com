// Run one batch: node batch.js <batchName> <file1.md> <file2.md> ...  (paths relative to repo src/content/blog)
// For each post: apply pali.js (mn*) or hanviet.js (ma*/sa*), then strip-verify against `git show main:` (must be 100% identical).
const {execFileSync,execSync}=require('child_process');const fs=require('fs'),path=require('path');
const REPO=path.resolve(__dirname,'../../../../workspace-builtwebsite/cusiminhvan-com');
const BLOG=path.join(REPO,'src/content/blog');const [,,batch,...files]=process.argv;
const results=[];
function stripAdded(s){return s.replace(/\r/g,'')
  .replace(/^<p class="(pali-deva|hanviet)".*\n/gm,'').replace(/\n<p class="(pali-deva|hanviet)".*$/gm,'')
  .replace(/<span class="deva" lang="pi-Deva">[^<]*<\/span> /g,'').replace(/ <span class="hanviet-inline">\([^<]*\)<\/span>/g,'')}
for(const f of files){
  const full=path.join(BLOG,f);const isMN=/^mn\d/.test(f);
  const out=execFileSync('node',[path.join(__dirname,isMN?'pali.js':'hanviet.js'),full,'apply']).toString().trim().split('\n').pop();
  const log=JSON.parse(out);
  const orig=execSync(`git show ${process.env.BASE||'main'}:src/content/blog/${f}`,{cwd:REPO}).toString('utf8');
  log.stripIdentical=stripAdded(fs.readFileSync(full,'utf8'))===orig.replace(/\r/g,'');
  results.push(log);console.log(f,JSON.stringify({blocks:log.blocks,skip:log.skipped&&log.skipped.length,inline:log.inline,ok:log.stripIdentical,countErr:log.countErr&&log.countErr.length,unk:log.unknown&&Object.keys(log.unknown).join('')}));
}
fs.writeFileSync(path.join(__dirname,'..',`log-${batch}.json`),JSON.stringify(results,null,1),'utf8');
