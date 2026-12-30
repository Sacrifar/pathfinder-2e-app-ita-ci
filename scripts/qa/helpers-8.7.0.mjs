// helpers (stile 8.7.0: ids.json = mappa chiave->id personaggio nella cartella di lavoro corrente; profilo di default "q870")
import { open, URL } from './lib-8.7.0.mjs';
import { testo } from './testi-app.mjs';
export { URL };
export async function start(opts={}){
  const o = await open(opts.profile||'q870', { fresh: opts.fresh, tieni: opts.tieni });
  const {page}=o; page.setDefaultTimeout(30000);
  await page.addInitScript(()=>{ try{ if(!localStorage.getItem('pf2e-language')) localStorage.setItem('pf2e-language','it'); }catch{} });
  // Le ricette mtab della versione 8.7.0 usano le linguette classiche.
  if(opts.mobile) await page.addInitScript(()=>localStorage.setItem('pf2e-mobile-ui','attuale'));
  if(opts.mobile) await page.setViewportSize({width:375,height:812}); else await page.setViewportSize({width:1280,height:800});
  return o;
}
export async function goSheet(page,id){
  await page.goto(URL+'/sheet'+(id?'/'+id:''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>/Stirpe|STIRPE|Ancestry|Menu/.test(document.body.innerText),null,{timeout:150000});
  await page.waitForTimeout(1200);
}
export async function row(page,label,idx=0){ return page.locator('.choice-content',{has:page.locator('.choice-label',{hasText:new RegExp('^'+label+'$','i')})}).nth(idx); }
export async function clickRow(page,label,idx=0){ const r=await row(page,label,idx); try{ await r.click({timeout:4000}); }catch{ await r.evaluate(e=>{e.scrollIntoView({block:'center'}); e.click();}); } await page.waitForTimeout(900); }
export async function modalText(page){ return page.evaluate(()=>{const m=document.querySelector('.modal-overlay:last-of-type, .modal-overlay'); return m?m.innerText:'';}); }
export async function modalItems(page){ return page.evaluate(()=>{const ms=[...document.querySelectorAll('.modal-overlay')]; const m=ms[ms.length-1]; return m?m.innerText.split('\n').filter(Boolean):[];}); }
export async function pickInModal(page,name,{exact=true}={}){
  const m=page.locator('.modal-overlay').last();
  const loc = exact? m.getByText(name,{exact:true}).first() : m.getByText(name).first();
  await loc.click(); await page.waitForTimeout(700);
}
export async function sheetSummary(page){ return (await page.locator('body').innerText()).split('\n').slice(0,24).join(' | '); }
export async function tab(page,name){
  await page.locator('.character-tab',{hasText:name}).first().click(); await page.waitForTimeout(900);
}
export async function mainText(page,max=2500){
  return page.evaluate((max)=>{ const el=document.querySelector('.sheet-main, .sheet-content, main')||document.body; return el.innerText.slice(0,max);},max);
}
export async function selectRow(page,label,name,{idx=0,confirm=true}={}){
  await clickRow(page,label,idx);
  await pickInModal(page,name);
  if(confirm){ const b=page.locator('.modal-overlay').last().getByRole('button',{name:/^Seleziona$/}); if(await b.count()) { await b.click(); await page.waitForTimeout(1200);} }
}
export async function newChar(page){
  await page.goto(URL+'/characters',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>/Nuovo personaggio|New character/.test(document.body.innerText),null,{timeout:150000});
  await page.getByText(/Nuovo personaggio/).first().click();
  await page.waitForFunction(()=>/Stirpe|STIRPE/.test(document.body.innerText),null,{timeout:150000});
  await page.waitForTimeout(1500);
  return page.url();
}
export async function setName(page,name){
  await page.locator('.edit-name-btn, button[title*="Rinomina"], .character-name-edit').first().click().catch(()=>{});
}
export async function setLevel(page,n){
  for(let i=0;i<40;i++){
    const lv=+(await page.locator('.level-number-new').first().innerText());
    if(lv===n) return lv;
    const bs=page.locator('.level-selector-header-new .level-btn');
    await (lv<n? bs.nth(1): bs.nth(0)).click(); await page.waitForTimeout(350);
  }
}
export function dumpOverlay(page,n=1500){ return page.evaluate((n)=>{const ms=[...document.querySelectorAll('.modal-overlay')]; return ms.length? ms[ms.length-1].innerText.slice(0,n):'(no modal)';},n); }
export async function bodyAfterTabs(page){ const t=await page.locator('body').innerText(); const i=t.lastIndexOf('Note\n'); return i>=0?t.slice(i+5):t; }
export async function pickFeat(page,label,idx,search,itName,{remove=false}={}){
  await clickRow(page,label,idx);
  const m=()=>page.locator('.modal-overlay').last();
  await m().getByPlaceholder(/Cerca/).fill(search); await page.waitForTimeout(500);
  const names=(await dumpOverlay(page,20000)).split('\n').filter(Boolean);
  if(!itName){ return {listed:names.slice(names.findIndex(x=>/Nascondi non/.test(x))+1).join(' | ').slice(0,600)}; }
  await pickInModal(page,itName);
  const det=(await dumpOverlay(page,20000)).split(itName).slice(-1)[0].slice(0,900).replace(/\n/g,' | ');
  if(remove){ await m().getByRole('button',{name:'Rimuovi'}).click(); await page.waitForTimeout(1000); return {det}; }
  const b=m().getByRole('button',{name:/^Seleziona$/}); const dis=await b.isDisabled();
  if(!dis){ await b.click(); await page.waitForTimeout(1500); }
  const follow=await page.locator('.modal-overlay').count()? (await dumpOverlay(page,800)).replace(/\n/g,' | '):null;
  return {det, selectDisabled:dis, follow};
}
export async function stored(page,id,fn){ const c=(await page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-characters')||'[]'))).find(c=>c.id===id); return fn(c); }
export async function report(page,id){
  await page.waitForTimeout(2500);
  return stored(page,id,c=>{
    const sk=Object.values(c.skills||{}).filter(v=>v.proficiency&&v.proficiency!=='untrained').map(v=>v.name+':'+v.proficiency[0]);
    const lores=(c.loreSkills||c.lores||[]);
    return JSON.stringify({lv:c.level,feats:c.feats.map(f=>f.featId+'@'+f.level+(f.choices?JSON.stringify(f.choices):'')),skills:sk.join(','),lores:JSON.stringify(lores).slice(0,300),innate:(c.spellcasting?.innateSpells||[]).map(s=>JSON.stringify(s)).join(' ; ').slice(0,900),speed:c.speed,senses:c.senses,weak:(c.weaknesses||[]).map(w=>w.type+w.value),res:(c.resistances||[]).map(w=>w.type+w.value),langs:c.languages});
  });
}
export async function situ(page){ const h=page.locator('.situational-header').first(); if((await h.getAttribute('aria-expanded'))!=='true'){ await h.click(); await page.waitForTimeout(600);} return page.locator('.situational-body').first().innerText().catch(()=> '(none)'); }
export async function toggleSitu(page,nameRe){ const g=page.locator('.situational-group',{hasText:nameRe}).first(); await g.locator('input[type=checkbox]').first().click(); await page.waitForTimeout(800); }
export async function slotIdx(page,label,level){
  return page.evaluate(({label,level})=>{
    let cur=null, n=0; const re=new RegExp('^'+label+'$','i');
    const all=[...document.querySelectorAll('*')].filter(e=>e.children.length===0);
    for(const e of all){ const t=(e.innerText||'').trim(); const m=t.match(/^LIVELLO (\d+)$/i); if(m){cur=+m[1];continue;} if(e.classList.contains('choice-label') && re.test(t)){ if(cur===level) return n; n++; } }
    return -1;
  },{label,level});
}
// ---- parte 2 ----
import fs from 'node:fs';
export function ids(){ return fs.existsSync('ids.json') ? JSON.parse(fs.readFileSync('ids.json')) : {}; }
export function saveId(key,id){ const o=ids(); o[key]=id; fs.writeFileSync('ids.json',JSON.stringify(o)); }
// create a character: anc (it name), her (it name or null => first heritage), cls (it name or null), level; returns id
export async function mkChar(page,key,{anc='Umano',her=null,cls=null,level=1}={}){
  await newChar(page);
  await selectRow(page,'Stirpe',anc);
  await clickRow(page,testo('builder.heritage'));
  if(her) await pickInModal(page,her); else await page.locator('.modal-overlay').last().getByText(/^[A-Z]/).nth(1).click().catch(()=>{});
  const b=page.locator('.modal-overlay').last().getByRole('button',{name:/^Seleziona$/});
  if(await b.count()){ await b.click().catch(()=>{}); await page.waitForTimeout(1000);} else await page.keyboard.press('Escape');
  if(cls) await selectRow(page,'Classe',cls);
  const id=(await chars_(page)).at(-1).id; saveId(key,id);
  if(level>1) await setLevel(page,level);
  return id;
}
export async function chars_(page){ return page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-characters')||'[]')); }
export async function trainSkills(page,names){
  await clickRow(page,'Addestramento abilità');
  for(const n of names){ await page.locator('.modal-overlay').last().getByText(n,{exact:true}).click(); await page.waitForTimeout(300); }
  await page.locator('.modal-overlay').last().getByRole('button',{name:'Applica'}).click(); await page.waitForTimeout(1200);
}
export async function tabs(page){ return page.locator('.character-tab').allInnerTexts(); }
export async function addCompanion(page,type,name='Test'){
  await tab(page,'Compagni');
  await page.getByText('+ Aggiungi famiglio o compagno').click(); await page.waitForTimeout(700);
  await page.getByText('Compagno animale',{exact:true}).click(); await page.waitForTimeout(1000);
  await page.getByPlaceholder(/nome|Nome/).first().fill(name).catch(()=>{});
  await page.getByText(type,{exact:true}).first().click(); await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Aggiungi',exact:true}).click(); await page.waitForTimeout(1800);
}
export async function innateTab(page,max=3000){
  await tab(page,'Incantesimi');
  await page.getByText('Incantesimi innati',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(900);
  return (await bodyAfterTabs(page)).replace(/\n/g,' | ').slice(0,max);
}
// child "scegli un incantesimo" slot: click row (label regex), pick spell button, confirm with 'Accetta'
export async function pickChildSpell(page,labelRe,spell){
  await page.locator('.choice-content',{has:page.locator('.choice-label',{hasText:labelRe})}).first().click(); await page.waitForTimeout(800);
  await pickInModal(page,spell,{exact:true});
  await page.locator('.modal-overlay').last().getByRole('button',{name:'Accetta',exact:true}).click(); await page.waitForTimeout(1200);
}
export async function addWeapon(page,search,name){
  await tab(page,'Armi'); await page.getByText('+ Aggiungi arma').click(); await page.waitForTimeout(900);
  const m=page.locator('.modal-overlay').last();
  await m.getByPlaceholder(/Cerca/).fill(search); await page.waitForTimeout(600);
  await m.getByText(name,{exact:true}).first().click(); await page.waitForTimeout(800);
  const btns=await m.locator('button').allInnerTexts();
  const b=m.locator('button.give-weapon-btn'); if(await b.count()){ await b.click().catch(()=>{}); await page.waitForTimeout(1200); }
  return btns.filter(x=>x.trim()).slice(-6);
}
// add gear via Equipaggiamento browser. category: 'Armatura'|'Scudo'|'Equipaggiamento'
export async function addGear(page,category,search,name,{buy=false}={}){
  await tab(page,'Equipaggiamento'); await page.getByText('+ Aggiungi equip.').click(); await page.waitForTimeout(1000);
  const m=page.locator('.modal-overlay').last();
  await m.getByText(category,{exact:true}).first().click(); await page.waitForTimeout(700);
  await m.getByPlaceholder(/Cerca/).fill(search); await page.waitForTimeout(700);
  await m.getByText(name,{exact:true}).first().click(); await page.waitForTimeout(700);
  await m.locator(buy? 'button.buy-btn' : 'button.give-btn').last().click(); await page.waitForTimeout(1000);
  for(let k=0;k<3 && await page.locator('.modal-overlay').count();k++){ await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
}
// ---- mobile (375x812) ----
export async function overflow(page){ return page.evaluate(()=>({iw:innerWidth,sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth, wide:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1 && r.width>0 && getComputedStyle(e).position!=='fixed';}).slice(0,5).map(e=>e.tagName+'.'+String(e.className).slice(0,40)+':'+Math.round(e.getBoundingClientRect().right))})); }
export async function mrow(page,label,idx=0){ return page.locator('button.mobile-build-choice',{hasText:new RegExp('^'+label,'i')}).nth(idx); }
export async function mclick(page,label,idx=0){ const r=await mrow(page,label,idx); await r.scrollIntoViewIfNeeded(); await r.click(); await page.waitForTimeout(900); }
export async function visibleButtons(page,re){ return page.evaluate((src)=>{const re=new RegExp(src,'i'); return [...document.querySelectorAll('button')].filter(b=>re.test(b.textContent)).map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim().slice(0,20),inView:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth, top:Math.round(r.top),bottom:Math.round(r.bottom)};});},re.source); }
export async function mtab(page,name){ await page.locator('button',{hasText:new RegExp('^'+name+'$','i')}).first().click(); await page.waitForTimeout(900); }
export async function mpick(page,rowLabel,name,{idx=0,search=null,confirm=true,shotName=null}={}){
  await mclick(page,rowLabel,idx);
  const m=page.locator('.modal-overlay').last();
  if(search){ await m.getByPlaceholder(/Cerca/).fill(search); await page.waitForTimeout(600); }
  await m.getByText(name,{exact:true}).first().click(); await page.waitForTimeout(800);
  const o=await overflow(page); const bt=await visibleButtons(page,/^(Seleziona|Annulla|Accetta)$/);
  if(shotName){ fs.mkdirSync('shots/q870',{recursive:true}); await page.screenshot({path:'shots/q870/'+shotName+'.png'}); }
  if(confirm){ const b=m.getByRole('button',{name:/^(Seleziona|Accetta)$/}); if(await b.count()){ await b.last().click(); await page.waitForTimeout(1300);} }
  return {sw:o.sw,iw:o.iw,btnsInView:bt.filter(b=>b.inView).map(b=>b.t)};
}
