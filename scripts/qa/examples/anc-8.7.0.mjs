// Ispeziona una stirpe + retaggio nel builder: dettaglio modali, stato salvato, tab Armi/Difesa/Dettagli/Incantesimi innati, picker talenti di stirpe.
// Uso (cartella di lavoro nello scratchpad): node anc-8.7.0.mjs "<Stirpe IT>" "<Retaggio IT>" <chiave> [mobile]
// Scrive out_<chiave>.txt e aggiunge l'id del PG a ids.json (nella cartella di lavoro).
import { start, newChar, selectRow, clickRow, pickInModal, dumpOverlay, tab, bodyAfterTabs, URL } from '../helpers-8.7.0.mjs';
import { testo } from '../testi-app.mjs';
import fs from 'node:fs';
const [,, anc, her, key, mobile] = process.argv;
const { page, shot, close, chars, errors } = await start({mobile: !!mobile});
const out=[];
await newChar(page);
await clickRow(page,'Stirpe'); await pickInModal(page,anc);
const det=await dumpOverlay(page,100000); out.push('ANC MODAL DETAIL:\n'+det.slice(det.lastIndexOf(anc+'\n')>0? det.lastIndexOf('\n'+anc+'\n'):0).slice(0,1400));
await shot(key+'_anc');
await page.locator('.modal-overlay').last().getByRole('button',{name:/^Seleziona$/}).click(); await page.waitForTimeout(1200);
await clickRow(page,testo('builder.heritage')); await pickInModal(page,her);
const hd=await dumpOverlay(page,100000); out.push('HERITAGE DETAIL:\n'+hd.split('\n').slice(-14).join(' | '));
await page.locator('.modal-overlay').last().getByRole('button',{name:/^Seleziona$/}).click(); await page.waitForTimeout(1500);
const cs=await chars(); const id=cs.at(-1).id;
const ids=fs.existsSync('ids.json')?JSON.parse(fs.readFileSync('ids.json')):{}; ids[key]=id; fs.writeFileSync('ids.json',JSON.stringify(ids));
const body=await page.locator('body').innerText();
out.push('HEADER: '+body.split('\n').slice(0,40).join(' | ').slice(0,500));
const c=cs.at(-1);
out.push('STORED: speed='+JSON.stringify(c.speed)+' senses='+JSON.stringify(c.senses)+' langs='+JSON.stringify(c.languages)+' weak='+JSON.stringify(c.weaknesses)+' res='+JSON.stringify(c.resistances)+' hp='+JSON.stringify(c.hitPoints));
for (const t of ['Armi','Difesa','Dettagli']) { await tab(page,t); out.push('== '+t+': '+(await bodyAfterTabs(page)).replace(/\n/g,' | ').slice(0,700)); }
if (await page.locator('.character-tab',{hasText:'Incantesimi'}).count()) { await tab(page,'Incantesimi'); await page.getByText('Incantesimi innati',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(600); out.push('== INNATI: '+(await bodyAfterTabs(page)).replace(/\n/g,' | ').slice(0,700)); }
// ancestry feat picker
await tab(page,'Armi');
await clickRow(page,'Talento di stirpe');
const fl=(await dumpOverlay(page,100000)).split('\n').filter(Boolean);
out.push('ANCESTRY FEAT PICKER ('+fl.length+' lines): '+fl.slice(0,200).join(' | ').slice(0,2500));
await shot(key+'_feats');
out.push('ERRORS: '+JSON.stringify(errors.slice(0,5)));
fs.writeFileSync('out_'+key+'.txt',out.join('\n\n'));
await close();
