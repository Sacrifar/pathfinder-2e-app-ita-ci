const fs=require('fs');
for (const v of ['d1440','d1920','m375']) {
  const r=JSON.parse(fs.readFileSync(`out/${v}.json`,'utf8'));
  const L=r.layout; const pick=k=>L[k]?`${k}: y=${L[k].top} x=${L[k].left} ${L[k].w}x${L[k].h}`:`${k}: null`;
  console.log('=== '+v, JSON.stringify(L.doc), 'worked',r.nextTurnWorked, 'cond',JSON.stringify(r.condPicker), 'editor',JSON.stringify(r.editorLayout));
  for (const k of ['sidebar','mainContent','mobileHeader','mobileNav','page','modeTabs','subTabs','sessionCard','players','notes','tracker','round','nextTurn','curRow','curHp','curAddCond','quickLookup','cheat','statblock','selector','strike','addCopies','quickAdd','bestiary','colStat']) console.log(pick(k));
  console.log('rowH',L.rowHeights.join(','));
  console.log('atNext',JSON.stringify(r.atNextTurn));
  console.log('logs',JSON.stringify(r.logs));
}
