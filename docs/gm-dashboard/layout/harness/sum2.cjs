const fs=require('fs');
const v=process.argv[2]; const r=JSON.parse(fs.readFileSync(`out/${v}.json`,'utf8'));
const mode=process.argv[3]||'small';
const seen={};
for (const [tab,list] of Object.entries(r.audits)) for (const a of list) {
  const key=a.sel; const e=(seen[key] ||= {sel:a.sel,tabs:new Set(),n:0,minSize:99,small:0,lowCr:0,minCr:99,trunc:0,sample:a.sample,crSample:'',fg:'',bg:''});
  e.tabs.add(tab.replace('combat_','c_')); e.n+=a.n; e.small+=a.small; e.lowCr+=a.lowCr; e.trunc+=a.trunc; if(a.minSize<e.minSize){e.minSize=a.minSize;e.sample=a.sample;} if(a.minCr<e.minCr){e.minCr=a.minCr;e.crSample=a.crSample;e.fg=a.fg;e.bg=a.bg;}
}
const L=Object.values(seen);
if(mode==='small'){ console.log('--- <13px ('+v+')'); L.filter(e=>e.small).sort((a,b)=>a.minSize-b.minSize).forEach(e=>console.log(`${e.minSize}px | ${e.sel} | n=${e.small} | ${[...e.tabs].join(',')} | "${e.sample}"`)); }
if(mode==='cr'){ console.log('--- contrasto ('+v+')'); L.filter(e=>e.lowCr).sort((a,b)=>a.minCr-b.minCr).forEach(e=>console.log(`${e.minCr.toFixed(2)} | ${e.sel} | n=${e.lowCr} | ${e.fg} on ${e.bg} | "${e.crSample}" | ${[...e.tabs].join(',')}`)); }
if(mode==='trunc'){ console.log('--- troncati ('+v+')'); L.filter(e=>e.trunc).forEach(e=>console.log(`${e.sel} | n=${e.trunc} | "${e.sample}" | ${[...e.tabs].join(',')}`)); }
