// Libreria QA principale (Playwright). Vedi docs/QA-PLAYBOOK.md.
// Profili, screenshot e console.log vanno nella cartella di lavoro CORRENTE (process.cwd()): lancia gli script da una cartella nello scratchpad, mai dal repo.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium, PORT, BASE, CHROMIUM_EXE } from './pw.mjs';
import { apriConProfilo, cartellaProfilo } from './profilo.mjs';
/** Radice del repo ricavata da import.meta.url (niente percorsi scritti a mano) */
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export { PORT, BASE };
export const DIR = process.cwd();
/** width/height: default 1280x800 (compatibilita'); la lista QA chiede 1440 -> `launch({ width: 1440, height: 900 })` (openFixture lo fa da solo).
 *  lang: 'it' (default) o 'en'; il profilo persistente ricorda la lingua, quindi con `lang` esplicito la si FORZA a ogni lancio. */
/** `opzioni`: opzioni Playwright aggiuntive del contesto (es. `args` di Chromium, `serviceWorkers: 'block'`).
 *  `fresh`: profilo vuoto, usa e getta: si elimina alla chiusura, anche se lo script fallisce. `tieni`: true = resta per lo script
 *  successivo, false = si elimina anche se era riusato (default: resta solo senza `fresh`). */
export async function launch({ mobile = false, profile = 'profile', fresh = false, tieni = !fresh, width, height, lang, opzioni = {} } = {}) {
  const ud = cartellaProfilo(DIR, profile);
  const ctx = await apriConProfilo(ud, () => chromium.launchPersistentContext(ud, {
    ...(CHROMIUM_EXE ? { executablePath: CHROMIUM_EXE } : {}),
    ...opzioni,
    headless: true,
    viewport: mobile ? { width: 375, height: 812 } : { width: width ?? 1280, height: height ?? 800 },
    isMobile: mobile, hasTouch: mobile,
    locale: 'it-IT', acceptDownloads: true,
  }), { nuovo: fresh, tieni });
  // `lang` forzata UNA volta per scheda (sessionStorage sopravvive ai reload): cosi' setLang('en') non viene annullata dal reload
  await ctx.addInitScript((forced) => { try { if (forced) { if (!sessionStorage.getItem('qa-lang-set')) { localStorage.setItem('pf2e-language', forced); sessionStorage.setItem('qa-lang-set', '1'); } } else if (!localStorage.getItem('pf2e-language')) localStorage.setItem('pf2e-language', 'it'); } catch {} }, lang ?? null);
  const page = ctx.pages()[0] || await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text().slice(0, 400)}`); });
  page.on('pageerror', e => logs.push(`[pageerror] ${String(e).slice(0, 400)}`));
  page.on('dialog', d => { logs.push(`[dialog] ${d.message().slice(0,100)}`); d.accept(); });
  return { ctx, page, logs };
}
export async function done(ctx, logs, tag) {
  try { fs.appendFileSync(`${DIR}/console.log`, `\n== ${tag}\n` + [...new Set(logs)].join('\n') + '\n'); } finally { await ctx.close(); }
}
export async function ready(page, url = BASE) {
  await page.goto(url);
  await page.waitForFunction(() => document.body.innerText.trim().length > 20, null, { timeout: 120000 });
}
export async function shot(page, name) { fs.mkdirSync(`${DIR}/shots`, { recursive: true }); await page.screenshot({ path: `${DIR}/shots/${name}.png` }); }
export async function openPack(page) {
  await page.getByRole('button', { name: /Pacchetto|Custom Pack/ }).first().click();
  await page.locator('.custom-pack-modal').waitFor();
}
export const txt = (page, sel) => page.evaluate(s => document.querySelector(s)?.innerText ?? '', sel);
export async function sheet(page, id) {
  await page.goto(`${BASE}/sheet/${id}`);
  await page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento|Loading/.test(t); }, null, { timeout: 150000 });
  await page.waitForTimeout(1500);
}
export const dumpControls = (page, root = '.custom-pack-modal') => page.evaluate(r => {
  const el = document.querySelector(r); if (!el) return 'no root';
  const out = [];
  el.querySelectorAll('input,select,textarea,button').forEach(c => {
    const lab = c.getAttribute('aria-label') || c.closest('label')?.innerText?.split('\n')[0] || c.placeholder || '';
    if (c.tagName === 'SELECT') out.push(`SELECT[${lab}] = ${c.value} {${[...c.options].map(o => o.value + '=' + o.text).join(' | ')}}`);
    else if (c.tagName === 'BUTTON') out.push(`BTN[${c.innerText.trim() || c.getAttribute('aria-label')}]`);
    else out.push(`${c.tagName}[${c.type}][${lab}] = ${c.type==='checkbox'?c.checked:c.value}`);
  });
  return out.join('\n');
}, root);
export async function setSel(page, label, v) {
  const loc = page.locator(`.custom-pack-modal select[aria-label="${label}"]`).first();
  try { await loc.selectOption(v); } catch { await loc.selectOption({ label: v }); }
}
export async function fillIn(page, label, v) {
  await page.locator(`.custom-pack-modal [aria-label="${label}"]`).first().fill(String(v));
}
export async function tab(page, re) { await page.getByRole('tab', { name: re }).first().click(); await page.waitForTimeout(250); }
export async function newBtn(page) { await page.getByRole('button', { name: /^\+ (Nuovo|Nuova)/ }).first().click(); await page.waitForTimeout(300); }
export async function save(page) { await page.getByRole('button', { name: /^Salva$/ }).first().click(); await page.waitForTimeout(400); }
export async function firstId(page) {
  await page.goto(`${BASE}/characters`);
  await page.waitForTimeout(1500);
  return page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') || '[]')[0]?.id);
}
export const body = (page, n = 3000) => page.evaluate(n => document.body.innerText.slice(0, n), n);
export async function pick(page, slot, name) {
  await page.getByText(slot).first().click();
  await page.waitForTimeout(800);
  const s = page.getByPlaceholder('Cerca...').first();
  if (await s.count()) { await s.fill(name); await page.waitForTimeout(500); }
  await page.getByText(name, { exact: true }).last().click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Seleziona$/ }).click();
  await page.waitForTimeout(1200);
}
export async function setLevel(page, n) {
  const bs = page.locator('.level-selector-header-new .level-btn');
  for (let i = 0; i < 40; i++) {
    const cur = +(await page.locator('.level-number-new').first().innerText());
    if (cur === n) return cur;
    await (cur < n ? bs.nth(1) : bs.nth(0)).click();
    await page.waitForTimeout(350);
  }
}
// --- navigazione scheda/builder (da helpers 8.7.0) ---
export const row = (page, label, idx = 0) => page.locator('.choice-content', { has: page.locator('.choice-label', { hasText: new RegExp('^' + label + '$', 'i') }) }).nth(idx);
export async function clickRow(page, label, idx = 0) {
  const r = row(page, label, idx);
  try { await r.click({ timeout: 4000 }); } catch { await r.evaluate(e => { e.scrollIntoView({ block: 'center' }); e.click(); }); }
  await page.waitForTimeout(900);
}
export const modal = (page) => page.locator('.modal-overlay').last();
export const modalText = (page, n = 2500) => page.evaluate(n => { const ms = [...document.querySelectorAll('.modal-overlay')]; return ms.length ? ms[ms.length - 1].innerText.slice(0, n) : '(no modal)'; }, n);
/** Apre lo slot (label, idx), cerca (se c'e' il campo) e seleziona il nome ESATTO (italiano), poi conferma. */
export async function selectRow(page, label, name, { idx = 0, search = true } = {}) {
  await clickRow(page, label, idx);
  const m = modal(page);
  if (search) { const s = m.getByPlaceholder(/Cerca/); if (await s.count()) { await s.first().fill(name); await page.waitForTimeout(500); } }
  await m.getByText(name, { exact: true }).first().click(); await page.waitForTimeout(600);
  const b = m.getByRole('button', { name: /^(Seleziona|Accetta)$/ });
  if (await b.count()) { await b.first().click(); await page.waitForTimeout(1200); }
}
/** Crea un PG vuoto da /characters e restituisce l'id (leggendo localStorage dopo la prima modifica: chiamare saveId dopo la prima scelta). */
export async function newChar(page) {
  await page.goto(`${BASE}/characters`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /Nuovo personaggio/.test(document.body.innerText), null, { timeout: 150000 });
  await page.getByText(/Nuovo personaggio/).first().click();
  await page.waitForFunction(() => /Stirpe|STIRPE/.test(document.body.innerText), null, { timeout: 150000 });
  await page.waitForTimeout(1500);
}
export const lastId = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') || '[]').at(-1)?.id);
export const chars = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') || '[]'));
/** Semina uno o più PG da file JSON (export "Esporta come JSON" della scheda, oggetto o array) in localStorage['pf2e-characters'].
 *  Chiamare dopo ready(page) (serve l'origine dell'app). `replace:true` sostituisce i PG presenti, altrimenti aggiunge/aggiorna per id.
 *  Ritorna gli id seminati; poi usare sheet(page, id). I file stanno in scripts/qa/fixtures/ (percorso assoluto o relativo alla cartella corrente). */
export async function seed(page, files, { replace = false } = {}) {
  const list = (Array.isArray(files) ? files : [files]).flatMap(f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(j) ? j : [j]; });
  await page.evaluate(({ list, replace }) => {
    const cur = replace ? [] : JSON.parse(localStorage.getItem('pf2e-characters') || '[]');
    for (const c of list) { const i = cur.findIndex(x => x.id === c.id); if (i >= 0) cur[i] = c; else cur.push(c); }
    localStorage.setItem('pf2e-characters', JSON.stringify(cur));
  }, { list, replace });
  return list.map(c => c.id);
}
/** Crea un PG completo dall'interfaccia: stirpe, background, classe (nomi italiani esatti). Ritorna l'id. */
export async function createChar(page, { ancestry = 'Umano', background = 'Accolito', cls = 'Guerriero', level = 1 } = {}) {
  await newChar(page);
  await selectRow(page, 'Stirpe', ancestry);
  const id = await lastId(page);
  await selectRow(page, 'Background', background);
  await selectRow(page, 'Classe', cls);
  if (level > 1) await setLevel(page, level);
  await page.waitForTimeout(2500);
  return id;
}
export async function sheetTab(page, name) { await page.locator('.character-tab', { hasText: name }).first().click(); await page.waitForTimeout(900); }
export async function openMenu(page) {
  const menu = page.getByRole('button', { name: /^Menu$/ }).first();
  // Telefono con la pagina scorsa: la testata compatta nasconde il Menu e ne ferma i clic; il fuoco la riapre (PhoneSheet.tsx)
  if (await page.locator('.phone-header.is-compact').count()) await menu.focus();
  await menu.click().catch(async () => { await page.locator('button:has-text("Menu")').first().click(); });
  await page.waitForTimeout(500);
}
export const stats = (page) => page.evaluate(() => {
  return document.body.innerText.slice(0, 700).replace(/\n/g, ' ');
});
export const readState = (page) => page.evaluate(() => {
  const t = document.body.innerText;
  const caEl = [...document.querySelectorAll('div,span')].find(e => /^\d+\s*\n\s*CA$/.test(e.innerText || '') && e.children.length <= 3);
  const m = (re) => (t.match(re) || [, '?'])[1];
  return {
    lvl: m(/LIVELLO\s*\n\s*(\d+)/), ca: caEl ? caEl.innerText.split('\n')[0] : '?',
    pf: m(/(\d+\s*\n?\s*\/\s*\n?\s*\d+)\s*\n\s*PF/i).replace(/\s+/g, ''),
    saves: (t.match(/TEM\s*\n\s*([+\-−]\d+)\s*\n\s*RIF\s*\n\s*([+\-−]\d+)\s*\n\s*VOL\s*\n\s*([+\-−]\d+)/) || []).slice(1).join(' '),
    perc: m(/PERCEZIONE\s*\n\s*([+\-−]\d+)/i), speed: m(/VELOCIT[ÀA]\s*\n\s*(\d+(?:,\d+)? (?:m|ft))/i), size: m(/TAGLIA\s*\n\s*(\w+)/i),
  };
});
/** Apre lo slot, cerca (nome EN o IT) e seleziona il primo risultato `.browser-item`; ritorna il nome scelto o null se Seleziona e' disabilitato. */
export async function pickFirst(page, label, search, { idx = 0, nth = 0 } = {}) {
  await clickRow(page, label, idx);
  const m = modal(page);
  await m.getByPlaceholder(/Cerca/).first().fill(search); await page.waitForTimeout(600);
  const it = m.locator('.browser-item').nth(nth);
  const name = await it.locator('.item-name').first().innerText();
  await it.click(); await page.waitForTimeout(600);
  const b = m.getByRole('button', { name: /^(Seleziona|Accetta)$/ });
  if (await b.isDisabled()) { await m.getByRole('button', { name: 'Annulla' }).click(); await page.waitForTimeout(400); return null; }
  await b.click(); await page.waitForTimeout(1200);
  return name;
}
export async function openCustomSlots(page) {
  await openMenu(page);                             // sul telefono il Menu e' solo un'icona: si trova per nome accessibile, non per testo
  await page.getByText(/^Custom: (incrementi|increases) \/ slots?$/).first().click(); await page.waitForTimeout(600);
}
export const closeTop = async (page) => { await modal(page).getByRole('button', { name: /^Chiudi$/ }).last().click(); await page.waitForTimeout(1200); };

// ====================================================================================================
// Lotto K (sf2-qa1-k): funzioni che ogni sessione QA si riscriveva (lib2/lib3, h.mjs, b-common.mjs...).
// Una riga d'uso per funzione; esempio completo: scripts/qa/examples/fixture-livello-modale.mjs.
// ====================================================================================================

// --- ricerca nei dati (lato Node, niente browser) -------------------------------------------------
const DATA = path.join(REPO, 'src', 'data', 'pf2e');
// Come il loader (pf2e-loader.ts): minuscolo, spazi → `-`, PARENTESI tolte («Signature Spell Expansion (Psychic)» → signature-spell-expansion-psychic); apostrofi, virgole e `!` RESTANO: `inhale,-exhale!`
const slugOf = (name) => String(name).toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '');
function walkJson(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkJson(p, out); else if (e.name.endsWith('.json') && !e.name.startsWith('_')) out.push(p);
  }
  return out;
}
let _index;
function dataIndex() {
  if (_index) return _index;
  _index = { feats: [], equipment: [], spells: [] };
  for (const [key, sub] of [['feats', 'feats'], ['equipment', 'equipment'], ['spells', 'spells']]) {
    const dir = path.join(DATA, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of walkJson(dir)) {
      try {
        const j = JSON.parse(fs.readFileSync(f, 'utf8'));
        if (!j?._id || !j?.name) continue;
        _index[key].push({ name: j.name, slug: slugOf(j.name), _id: j._id, level: Number(j.system?.level?.value ?? 0), type: j.type, traits: j.system?.traits?.value ?? [], bulk: j.system?.bulk?.value, hp: j.system?.hp?.value, maxHp: j.system?.hp?.max, acBonus: j.system?.acBonus, dexCap: j.system?.dexCap, path: path.relative(REPO, f).replace(/\\/g, '/') });
      } catch { /* JSON non leggibile: saltato */ }
    }
  }
  return _index;
}
function findIn(list, nameOrSlug, what) {
  const q = String(nameOrSlug).toLowerCase();
  const hit = list.filter(x => x.name.toLowerCase() === q || x.slug === q || x._id === nameOrSlug);
  if (hit.length) return hit[0];
  const near = list.filter(x => x.name.toLowerCase().includes(q.split(/[\s,'-]+/).filter(w => w.length > 3)[0] ?? q)).slice(0, 8).map(x => `${x.name} (${x.slug})`);
  throw new Error(`${what} «${nameOrSlug}» non trovato nei dati (simili: ${near.join(', ') || 'nessuno'})`);
}
/** name|slug|_id -> { name, slug, _id, level, type, traits, path }; lancia se il talento non esiste. Uso: `findFeat('Inhale, Exhale!').slug` */
export const findFeat = (name) => findIn(dataIndex().feats, name, 'talento');
/** Come findFeat per equipaggiamento (armi, armature, oggetti). Uso: `findItem('Shield Boss').type` -> 'weapon' */
export const findItem = (name) => findIn(dataIndex().equipment, name, 'oggetto');

// --- ricette in memoria (per openFixture({ mutate })) ---------------------------------------------
/** Aggiunge un talento al PG (oggetto) con lo slug giusto; `level` default = livello del talento. Uso: `mutate: c => addFeat(c, 'Dragonet Breath', 1, { slotType: 'ancestry' })` */
export function addFeat(c, nameOrSlug, level, extra = {}) {
  const f = findFeat(nameOrSlug);
  c.feats = [...(c.feats ?? []), { featId: f.slug, level: level ?? f.level ?? 1, source: 'class', slotType: 'class', ...extra }];
  return c;
}
/** Aggiunge un'arma/armatura/scudo/oggetto all'inventario; `equip` indossa/investe (oggetti) o equipaggia (armature, scudi con i PF dai dati). Uso: `addItem(c, 'Rapier', { hands: 1 })`.
 *  ATTENZIONE ALL'INGOMBRO: il limite e' 5 + For (10 con For 20) e Q01/Q02 stanno gia' al limite con la Full Plate (4): aggiungere un'arma (Spadone 2, Spada bastarda 1...)
 *  rende la scheda ingombrata (Maldestro 1, −3 m, `encumberedByBulk`). Per CC-12 e simili togli prima la Full Plate dall'inventario, oppure usa una variante (Q02b). */
export function addItem(c, nameOrSlug, { hands, equip = false } = {}) {
  const it = findItem(nameOrSlug);
  const instanceId = `qa-kit-${(c.equipment ?? []).length}`;
  // come l'app: l'ARMATURA con il tratto `invested` equipaggiata e' investita (le sue regole altrimenti sono scartate); lo SCUDO non si investe mai da solo; gli altri oggetti indossati si investono.
  // Il limite di investitura NON e' controllato (mutate lavora in memoria): tienilo a mente con piu' oggetti. Il peso viene da `system.bulk` ('L' = 0,1).
  const investable = (it.traits ?? []).some(t => String(t).toLowerCase() === 'invested');
  const worn = equip && it.type !== 'armor' && it.type !== 'weapon' && it.type !== 'shield';
  const bulk = it.bulk === 'L' ? 0.1 : Number(it.bulk) || 0;
  const entry = { id: it._id, instanceId, name: it.name, bulk, ...(hands ? { wielded: { hands } } : {}), ...(worn ? { worn: true, invested: true } : {}), ...(equip && it.type === 'armor' && investable ? { invested: true } : {}) };
  c.equipment = [...(c.equipment ?? []), entry];
  if (equip && it.type === 'armor') {
    c.equippedArmor = it._id; c.equippedArmorInstanceId = instanceId;
    // bonus e Des max dell'armatura dai dati (come equipArmorFromInventory); il ricalcolo NON li riscrive
    c.armorClass = { ...(c.armorClass ?? { base: 10, proficiency: 'untrained' }), acBonus: it.acBonus ?? 0, dexCap: it.dexCap ?? 99, itemBonus: 0 };
  }
  if (equip && it.type === 'shield') {
    c.equippedShield = it._id; c.equippedShieldInstanceId = instanceId;
    // come equipShieldFromInventory: PF dello scudo dai dati (system.hp.value, tetto system.hp.max), non alzato
    c.shieldState = { currentHp: Math.min(it.hp ?? 0, it.maxHp ?? it.hp ?? 0), raised: false };
  }
  return c;
}
/** Imposta `classSpecializationId` (istinto, mistero, mutagenista...: id, NON il nome). Uso: `setSpec(c, 'instinct_giant')` */
export const setSpec = (c, classSpecializationId) => { c.classSpecializationId = classSpecializationId; return c; };

// --- apertura del PG, livello, lingua -------------------------------------------------------------
/** Livello del PG (desktop e mobile) letto dal salvataggio. Uso: `await curLevel(page)` -> 12 */
export const curLevel = (page) => page.evaluate(() => {
  const id = location.pathname.split('/')[2];
  const c = JSON.parse(localStorage.getItem('pf2e-characters') || '[]').find(x => x.id === id);
  return c?.level ?? null;
});
/** Porta il livello a `n` (desktop: .level-btn; mobile: pulsanti «Diminuisci/Aumenta: Livello» della tab Creazione, dove `setLevel` NON funziona). Uso: `await setLevelAny(page, 9, { mobile })` */
export async function setLevelAny(page, n, { mobile = false } = {}) {
  if (!mobile) { await setLevel(page, n); return curLevel(page); }
  if (await page.locator('.phone-dock').count()) await altroTelefono(page);
  else await page.getByText(/^(Creazione|Build)$/).first().click().catch(() => {});
  for (let i = 0; i < 40; i++) {
    const cur = await curLevel(page);
    if (cur === n) return cur;
    await page.getByRole('button', { name: cur < n ? /(Aumenta|Increase).*(Livello|Level)/i : /(Diminuisci|Decrease).*(Livello|Level)/i }).first().click();
    // attesa su CONDIZIONE: il livello salvato cambia (se il pulsante non ha effetto, es. livello 20, si esce dopo 5 s)
    await page.waitForFunction(prev => { const id = location.pathname.split('/')[2]; return JSON.parse(localStorage.getItem('pf2e-characters') || '[]').find(x => x.id === id)?.level !== prev; }, cur, { timeout: 5000 }).catch(() => {});
  }
  return curLevel(page);
}
/** Imposta pf2e-language ('it'|'en') nel profilo e ricarica (il profilo persistente la ricorda). Uso: `await setLang(page, 'it')` */
export async function setLang(page, lang) {
  await page.evaluate(l => localStorage.setItem('pf2e-language', l), lang);
  await page.reload();
  await page.waitForFunction(() => document.body.innerText.trim().length > 20, null, { timeout: 120000 });
}
/** Semina una fixture (opz. modificata in memoria da `mutate(c)`), apre /sheet/<id> e fa il giro − / + di livello (il PG seminato NON e' ricalcolato all'apertura).
 *  `mobile:true` -> 375x812 e giro dai pulsanti Creazione; altrimenti 1440x900. `relevel:false` salta il giro. Il JSON modificato NON va nel repo (si semina da memoria).
 *  Uso: `const { page, ctx, logs, id } = await openFixture('Q27-guerriero-corsaro-sottomarino-L5', { mutate: c => addItem(c, 'Dagger', { hands: 1 }) })` (la Falcata c'e' gia' in Q27) */
export async function openFixture(name, { mutate, mobile = false, width = 1440, height = 900, profile = 'qa', lang = 'it', relevel = true, replace = false, fresh = false, tieni = !fresh, opzioni } = {}) {
  const aperto = await launch({ mobile, profile, width, height, lang, fresh, tieni, opzioni });
  // chi chiama non ha ancora il contesto da chiudere: se la preparazione fallisce lo si chiude qui
  try { return await preparaFixture(aperto, name, { mutate, mobile, relevel, replace }); } catch (e) { await aperto.ctx.close().catch(() => {}); throw e; }
}
async function preparaFixture({ ctx, page, logs }, name, { mutate, mobile, relevel, replace }) {
  await ready(page);
  const file = path.isAbsolute(name) ? name : path.join(REPO, 'scripts', 'qa', 'fixtures', name.endsWith('.json') ? name : `${name}.json`);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  const c = Array.isArray(parsed) ? parsed[0] : parsed;
  if (mutate) mutate(c);
  await page.evaluate(({ c, replace }) => {
    const cur = replace ? [] : JSON.parse(localStorage.getItem('pf2e-characters') || '[]');
    const i = cur.findIndex(x => x.id === c.id); if (i >= 0) cur[i] = c; else cur.push(c);
    localStorage.setItem('pf2e-characters', JSON.stringify(cur));
  }, { c, replace });
  await sheet(page, c.id);
  const level = c.level;
  if (relevel && level > 1) { await setLevelAny(page, level - 1, { mobile }); await setLevelAny(page, level, { mobile }); }
  return { ctx, page, logs, id: c.id, level };
}

// --- modali e pannelli ----------------------------------------------------------------------------
/** Chiude tutti i modali aperti (Chiudi/Annulla/Esc). Uso: `await closeAllModals(page)` */
export async function closeAllModals(page) {
  // il pannello dadi (.dice-box-panel) copre il resto della scheda: si chiude col suo pulsante «Chiudi»
  const dice = page.locator('.dice-box-panel button[title="Chiudi"], .dice-box-panel button[aria-label="Chiudi"], .dice-box-panel button[title="Close"], .dice-box-panel button[aria-label="Close"]').first();
  if (await dice.count()) { await dice.click().catch(() => {}); await page.waitForTimeout(500); }
  // «Regole Varianti» (VariantRulesPanel) e' un overlay con stile in linea, SENZA `.modal-overlay`: si riconosce dal titolo e si chiude col suo pulsante Chiudi
  const variantTitle = page.getByRole('heading', { name: /^(Regole Varianti|Variant Rules)$/ });
  if (await variantTitle.count()) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // se Escape non basta: il «Chiudi» DEL PANNELLO (il div piu' interno che contiene il titolo e un pulsante Chiudi = la sua testata), non l'ultimo pulsante della pagina
    if (await variantTitle.count()) {
      const closeBtn = page.getByRole('button', { name: /^(Chiudi|Close)$/ });
      await page.locator('div').filter({ has: variantTitle }).filter({ has: closeBtn }).last().getByRole('button', { name: /^(Chiudi|Close)$/ }).first().click().catch(() => {});
      await page.waitForTimeout(400);
    }
  }
  for (let i = 0; i < 6; i++) {
    if (!(await page.locator('.modal-overlay').count())) return;
    const b = page.locator('.modal-overlay').last().getByRole('button', { name: /^(Chiudi|Annulla|Close|Cancel)$/ });
    if (await b.count()) await b.last().click().catch(() => {}); else await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
}
/** Apre il modale di classe: desktop `span.character-class` (con piu' meccaniche, ad es. Archetipo Gratuito acceso, si apre un menu «Meccaniche di classe»: scegliere con `name`);
 *  mobile: NON c'e' `span.character-class`, si va in tab Creazione -> «Privilegi e scelte di classe». Aspetta `.modal-overlay` (tarda). Ritorna true/false.
 *  Uso: `await openClassModal(page, { mobile })` oppure `{ name: /Posizioni|Stance/ }` per la voce del menu (con `name` e voce assente ritorna false; senza `name` e con il menu aperto ritorna true sul menu) */
export async function openClassModal(page, { name, mobile = false } = {}) {
  await closeAllModals(page);
  if (mobile) {
    if (await page.locator('.phone-dock').count()) await altroTelefono(page);
    else await page.getByText(/^(Creazione|Build)$/).first().click().catch(() => {});
    await page.waitForTimeout(400);
    await page.getByText(/Privilegi e scelte di classe|Class features and choices/i).first().click();
  } else {
    await page.locator('span.character-class').first().click();
    // si ASPETTA l'overlay prima di contarlo (il menu o il modale arrivano dopo il clic; il modale e' lazy)
    await page.locator('.modal-overlay').last().waitFor({ timeout: 8000 }).catch(() => {});
    if (name) {
      // Il menu «Meccaniche di classe» (ClassModalHost, piu' di un modale disponibile) e' esso stesso un `.modal-overlay > .selection-modal`: prima si contava
      // l'overlay, quindi con il menu aperto `name` veniva ignorato. Ora si riconosce il menu dal TITOLO e si clicca la voce; se la voce non c'e' ritorna false.
      const menu = page.locator('.modal-overlay').last().locator('.selection-modal', { has: page.getByRole('heading', { name: /^(Meccaniche di classe|Class mechanics)$/ }) });
      if (await menu.count()) {
        const entry = menu.locator('.modal-content button').filter({ hasText: name }).first();
        if (!(await entry.count())) return false;
        await entry.click();
        await menu.waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
      } else if (!(await page.locator('.modal-overlay').count())) {
        // ripiego di prima: nessun overlay (versioni dell'app con il menu in un'altra forma): voce cercata per testo
        await page.getByText(name).first().click().catch(() => {});
      }
    }
  }
  try { await page.locator('.modal-overlay').last().waitFor({ timeout: 8000 }); return true; } catch { return false; }
}
/** Clic su una tab interna del modale (nome o regex). Uso: `await modalTab(page, /Talenti/)` */
export async function modalTab(page, nameRe) {
  const m = modal(page);
  const prev = await modalText(page, 20000);
  const t = m.getByRole('tab', { name: nameRe }).first();
  if (await t.count()) await t.click(); else await m.getByText(nameRe).first().click();
  // attesa su CONDIZIONE: il testo dell'ultimo modale cambia (se la tab era gia' attiva si esce dopo 3 s)
  await page.waitForFunction(p => { const ms = [...document.querySelectorAll('.modal-overlay')]; return ms.length && ms[ms.length - 1].innerText.slice(0, 20000) !== p; }, prev, { timeout: 3000 }).catch(() => {});
}
/** Posizione/chip della barra armi: `.weapon-stance-bar button[aria-pressed]`; `on` true/false. Uso: `await stanceChip(page, /Sangue/, true)` */
export async function stanceChip(page, nameRe, on = true) {
  const b = page.locator('.weapon-stance-bar button', { hasText: nameRe }).first();
  if (!(await b.count())) return null; // nessun chip (il Guerriero NON ha la barra: la posizione si gestisce solo dal modale)
  const pressed = async () => (await b.getAttribute('aria-pressed')) === 'true';
  if ((await pressed()) !== on) { await b.click(); await page.waitForTimeout(600); }
  return pressed();
}
/** Guerriero (e modali con `.stance-card`): la posizione si attiva da `div.stance-action` dentro la carta («Entra nella Posizione»), non da un <button>; i nomi sono quelli IT
 *  (es. «Posizione Incrollabile»). Va chiamata con la tab Posizioni del modale aperta. Ritorna true se la carta ora mostra «Esci dalla Posizione». Uso: `await enterStance(page, /Posizione Incrollabile/)` */
export async function enterStance(page, nameRe) {
  const card = modal(page).locator('.stance-card', { hasText: nameRe }).first();
  await card.locator('.stance-action', { hasText: /Entra nella Posizione|Enter Stance/i }).first().click();
  await card.locator('.stance-action', { hasText: /Esci dalla Posizione|Exit Stance/i }).first().waitFor({ timeout: 5000 }).catch(() => {});
  return /Esci dalla Posizione|Exit Stance/i.test(await card.innerText());
}

// --- effetti e pannello situazionale ---------------------------------------------------------------
/** +Bonus -> Effetti -> cerca -> clic sulla voce (-> Attiva). Uso: `await addEffect(page, 'Parata da Duello')` */
export async function addEffect(page, nameIT, { activate = true } = {}) {
  const before = await page.locator('.active-effect-card').count();
  await page.locator('button:has-text("+Bonus")').first().click(); // button.survival-action-btn
  const tab = modal(page).locator('button.buff-tab', { hasText: /^(Effetti|Effects)/ }).first(); // le tab del +Bonus sono button.buff-tab (non role=tab)
  await tab.waitFor({ timeout: 8000 });
  await tab.click();
  const s = modal(page).getByPlaceholder(/Cerca|Search/).last(); if (await s.count()) await s.fill(nameIT);
  const item = modal(page).getByText(nameIT, { exact: false }).last();
  await item.waitFor({ timeout: 8000 });                                      // attese su condizione: la voce cercata compare nell'elenco
  await item.click();
  if (activate) {
    await modal(page).getByRole('button', { name: /^(Attiva|Applica|Activate|Apply)/ }).first().click().catch(() => {});
    await page.waitForFunction(n => document.querySelectorAll('.active-effect-card').length > n, before, { timeout: 5000 }).catch(() => {}); // l'effetto attivo compare
  }
}
/** Righe del pannello Effetti situazionali: [{ label, checked }] (espande l'intestazione se chiusa). Uso: `(await sitList(page)).filter(r => r.checked)` */
export async function sitList(page) {
  const head = page.locator('.situational-header').first();
  if (await head.count() && (await head.getAttribute('aria-expanded')) === 'false') { await head.click(); await page.waitForTimeout(400); }
  return page.evaluate(() => [...document.querySelectorAll('.situational-group input[type=checkbox]')].map(i => ({
    label: (i.closest('label')?.innerText || i.parentElement?.innerText || '').replace(/\s+/g, ' ').trim(), checked: i.checked,
  })));
}
/** Accende/spegne la riga del pannello situazionale il cui testo corrisponde a `labelRe`. Uso: `await sitToggle(page, /Triangolare/, true)` */
export async function sitToggle(page, labelRe, on = true) {
  await sitList(page);
  const label = page.locator('.situational-group label.situational-toggle', { hasText: labelRe }).first();
  const box = label.locator('input[type=checkbox]');
  if ((await box.isChecked()) !== on) {
    await label.click();                                                       // si clicca la label (l'input e' coperto)
    const handle = await box.elementHandle();
    await page.waitForFunction(([el, want]) => el.checked === want, [handle, on], { timeout: 5000 }).catch(() => {}); // attesa su condizione: lo stato cambia
  }
  return box.isChecked();
}

// --- incantesimi, tiri ------------------------------------------------------------------------------
/** A L20 i ranghi 1-8 sono COMPRESSI (`button.spell-rank-toggle[aria-expanded=false]`) e lo stato e' per PG: aprirli prima di giudicare «Non preparato». Uso: `await expandRanks(page)` */
export async function expandRanks(page) {
  for (let i = 0; i < 20; i++) {
    const b = page.locator('button.spell-rank-toggle[aria-expanded=false]').first();
    if (!(await b.count())) return;
    await b.click(); await page.waitForTimeout(250);
  }
}
/** Titoli (title/aria-label) dei pulsanti dadi: sono il testo vero del tiro (es. «Tiro del danno: 5d6 fuoco + 2 persistent»). Uso: `await diceTitles(page)` */
export const diceTitles = (page) => page.evaluate(() => [...document.querySelectorAll('.attack-btn, .damage-btn, [class*=dice] button')].map(b => b.title || b.getAttribute('aria-label') || '').filter(Boolean));
/** Tira «Attacco» dalla card arma (`.weapon-card` che contiene `nameRe`), apre `.dice-box-panel`, digita la CA DOPO il tiro (`.save-outcome-dc input`, aria-label «CA»)
 *  e legge totale e note di esito (`.total-value`, `.save-outcome-notes`). Le note si leggono anche senza forzare l'esito; Math.random NON governa i dadi.
 *  Uso: `const r = await roll(page, /Spada da Lato/, { ac: 25 })` -> { total, notes } */
export async function roll(page, nameRe, { ac } = {}) {
  const card = page.locator('.weapon-card', { hasText: nameRe }).first();
  await card.locator('.attack-btn.main-attack').first().click();           // apre il pannello dadi (non tira)
  await page.locator('.dice-box-panel').first().waitFor({ timeout: 10000 });
  // attese su CONDIZIONI (non a tempo): il pulsante «Attacco (1d20+N)» / «Attack (…)» del pannello, poi un totale numerico, poi il campo CA
  const attack = page.locator('.dice-box-panel button[title^="Attacco ("], .dice-box-panel button[title^="Attack ("]').first();
  await attack.waitFor({ timeout: 10000 });
  await attack.click();                                                      // il tiro parte da qui
  await page.waitForFunction(() => /\d/.test(document.querySelector('.total-value')?.textContent ?? ''), null, { timeout: 15000 });
  const f = page.locator('.save-outcome-dc input').first();
  await f.waitFor({ timeout: 8000 }).catch(() => {});
  if (ac !== undefined && await f.count()) {
    await f.fill(String(ac));
    await page.waitForFunction(() => !!document.querySelector('.save-outcome-notes'), null, { timeout: 5000 }).catch(() => {}); // le note compaiono dopo la CA
  }
  return page.evaluate(() => ({
    total: document.querySelector('.total-value')?.innerText ?? null,
    notes: document.querySelector('.save-outcome-notes')?.innerText ?? '',
  }));
}

// --- lettura del testo (niente screenshot: costano contesto) --------------------------------------
/** Testo del corpo pagina (n caratteri). Uso: `console.log(await pageText(page, 2000))` */
export const pageText = (page, n = 4000) => page.evaluate(n => document.body.innerText.slice(0, n), n);
/** Testo di una zona per selettore CSS (es. '.defense-panel'). Uso: `await zoneText(page, '.situational-group')` */
export const zoneText = (page, sel, n = 3000) => page.evaluate(([s, n]) => [...document.querySelectorAll(s)].map(e => e.innerText).join('\n---\n').slice(0, n), [sel, n]);
/** Overflow orizzontale: { sw, iw } (scrollWidth > innerWidth = difetto). Uso: `await overflowX(page)` */
export const overflowX = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
export const altroTelefono = page => page.locator('.phone-dock').getByRole('button', { name: /^(Altro|More)$/ }).click();

/** Visita tutte le pagine disponibili per il PG, anche quelle dietro Altro. Riposo apre una finestra. */
export async function* pagineTelefono(page) {
  const dock = page.locator('.phone-dock button');
  await dock.first().waitFor();
  for (const button of await dock.all()) {
    await button.click();
    const label = (await button.innerText()).trim();
    if (!await page.locator('.phone-strike-tabs').count()) {
      yield label;
      continue;
    }
    const selected = await page.locator('.phone-strike-tabs [aria-selected="true"]').getAttribute('id');
    const select = async key => {
      const tab = page.locator(`#strike-tab-${key}`);
      await tab.click();
      const panel = key === 'impulses' ? '.impulse-panel' : '.weapons-panel';
      await page.locator(`#strike-panel-${key} ${panel}`).waitFor();
      return (await tab.innerText()).trim();
    };
    try {
      for (const key of ['impulses', 'weapons']) yield `${label} · ${await select(key)}`;
    } finally {
      await page.locator(`#${selected}`).click();
    }
  }
  await altroTelefono(page);
  const links = page.locator('.phone-links button:not([aria-haspopup])');
  await links.first().waitFor();
  for (const link of await links.all()) {
    await altroTelefono(page);
    const label = (await link.innerText()).trim();
    await link.click();
    await page.locator('.phone-back').waitFor();
    yield label;
  }
}

/** Testo di ogni tab della scheda (+ del modale di classe se `modal`): { 'Difesa': '...', ... } per confrontare due stati. Uso: `const a = await dumpTabs(page)` */
export async function dumpTabs(page, { modal: withModal = false } = {}) {
  const out = {};
  if (await page.locator('.phone-dock').count()) {
    for await (const label of pagineTelefono(page)) {
      await page.locator('.mobile-sheet-content > [role=status]').waitFor({ state: 'hidden' });
      out[label] = await page.locator('body').innerText();
    }
    if (withModal && await openClassModal(page, { mobile: true })) { out['(modale di classe)'] = await modalText(page, 8000); await closeAllModals(page); }
    return out;
  }
  const sel = (await page.locator('.mobile-sheet-tabs [role=tab]').count()) ? '.mobile-sheet-tabs [role=tab]' : '.character-tab'; // mobile / desktop
  const n = await page.locator(sel).count();
  for (let i = 0; i < n; i++) {
    const t = page.locator(sel).nth(i);
    const label = (await t.innerText()).trim();
    const prev = await page.evaluate(() => document.body.innerText);
    await t.click();
    // attesa su CONDIZIONE: il testo della pagina cambia rispetto alla tab precedente (3 s al massimo se due tab hanno lo stesso testo)
    await page.waitForFunction(p => document.body.innerText !== p, prev, { timeout: 3000 }).catch(() => {});
    out[label] = await page.evaluate(() => document.body.innerText);
  }
  if (withModal && await openClassModal(page)) { out['(modale di classe)'] = await modalText(page, 8000); await closeAllModals(page); }
  return out;
}
/** Righe che cambiano tra due testi (o due dumpTabs). Uso: `diffTexts(prima, dopo)` -> ['- vecchia', '+ nuova'] */
export function diffTexts(a, b) {
  if (typeof a === 'object' && typeof b === 'object') return Object.keys({ ...a, ...b }).flatMap(k => diffTexts(a[k] ?? '', b[k] ?? '').map(l => `[${k}] ${l}`));
  const A = new Set(String(a).split('\n').map(s => s.trim()).filter(Boolean)), B = new Set(String(b).split('\n').map(s => s.trim()).filter(Boolean));
  return [...[...A].filter(x => !B.has(x)).map(x => `- ${x}`), ...[...B].filter(x => !A.has(x)).map(x => `+ ${x}`)];
}
/** Menu -> «Configura regole varianti» -> clic sul titolo, IDEMPOTENTE (legge `variantRules[key]` salvato; `on` = stato voluto). Ritorna lo stato finale.
 *  Uso: `await setVariantRule(page, /Archetipo Gratuito|Free Archetype/, { key: 'freeArchetype', on: true })` */
export async function setVariantRule(page, titleRe, { key = 'freeArchetype', on = true } = {}) {
  // idempotente: legge lo stato SALVATO (`variantRules[key]`) e clicca solo se e' diverso (il toggle e' un div senza aria)
  const state = () => page.evaluate(k => { const id = location.pathname.split('/')[2]; return !!JSON.parse(localStorage.getItem('pf2e-characters') || '[]').find(x => x.id === id)?.variantRules?.[k]; }, key);
  if ((await state()) === on) return on;
  await openMenu(page);
  await page.getByText(/Configura regole varianti|Configure Variant Rules/i).first().click();
  // Il titolo si cerca DENTRO il pannello (il div piu' interno con intestazione e regola): nella scheda sotto c'e' lo stesso testo nella nota «Inattivo: Archetipo Gratuito disattivato»
  const heading = page.getByRole('heading', { name: /^(Regole Varianti|Variant Rules)$/ });
  const title = page.locator('div').filter({ has: heading }).filter({ has: page.getByText(titleRe) }).last().getByText(titleRe).first();
  await title.waitFor({ timeout: 8000 });           // attese su condizione: il titolo della regola e poi lo stato salvato che cambia
  await title.click();
  await page.waitForFunction(([k, want]) => { const id = location.pathname.split('/')[2]; return !!JSON.parse(localStorage.getItem('pf2e-characters') || '[]').find(x => x.id === id)?.variantRules?.[k] === want; }, [key, on], { timeout: 5000 }).catch(() => {});
  return state();
}
