// Elenco delle schermate, viewport e giro di navigazione condivisi da scatti.mjs (confronto prima/dopo) e layout.mjs
// (controlli assoluti). Vedi docs/QA-PLAYBOOK.md. Qui non c'è nessun controllo: solo "porta la pagina nello stato X a
// larghezza Y" e chiama la funzione di chi lo usa.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inParallelo } from './parallelo.mjs';
import { voce } from './testi-app.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIX = (f) => path.join(HERE, 'fixtures', f);
const CLASSI_DIR = path.join(HERE, '..', '..', 'src', 'data', 'pf2e', 'classes');

// ---- Viewport. `mobile` = layout mobile dell'app (max-width 767px, vedi useMediaQuery in CharacterSheetPage): decide le
// tab da cliccare. `touch` = dispositivo touch emulato (controllo dei bersagli): 768 è layout desktop ma tablet. ----
export const VIEWPORTS = {
  desktop: { w: 1440, h: 900, mobile: false, touch: false },
  mobile: { w: 375, h: 812, mobile: true, touch: true },
  1024: { w: 1024, h: 768, mobile: false, touch: false },
  1280: { w: 1280, h: 800, mobile: false, touch: false },
  360: { w: 360, h: 740, mobile: true, touch: true },
  768: { w: 768, h: 1024, mobile: false, touch: true },
};
export const VP_ALIAS = { 1440: 'desktop', 375: 'mobile' };
export const VP_TUTTI = ['desktop', '1280', '1024', '768', 'mobile', '360'];
export const VP_BASE = ['desktop', 'mobile'];

/** Traduce `--vp` (nomi o larghezze, separati da virgola; `tutti`) in chiavi di VIEWPORTS, nell'ordine di VP_TUTTI. */
export function risolviViewport(arg, predefiniti) {
  if (!arg) return predefiniti;
  if (arg === 'tutti') return VP_TUTTI;
  const chiavi = arg.split(',').map(s => s.trim()).filter(Boolean).map(s => VP_ALIAS[s] || s);
  const ignoti = chiavi.filter(k => !VIEWPORTS[k]);
  if (ignoti.length) throw new Error('Viewport sconosciuto: ' + ignoti.join(', ') + ' (validi: ' + VP_TUTTI.join(', ') + ', tutti)');
  return VP_TUTTI.filter(k => chiavi.includes(k));
}

// ---- Schermate. `fix` = fixture da aprire (null = nessuna scheda); `url` per le pagine senza scheda. `tab` = {d: tab desktop,
// m: tab mobile}; `apri` = azione che porta la schermata nello stato da fotografare; `scope` = selettore della radice da
// controllare quando è aperto un modale (il resto della pagina è coperto e viene già controllato nella sua schermata). ----
const FIX_GUERRIERO = 'A-guerriero-rune-incorporate-L5.json';
const FIX_MAGO = 'Cbis-goblin-dokkaebi-mago-innato.json';
const FIX_CINETICISTA = 'E-cineta-weapon-infusion-L5.json';
const FIX_EVOCATORE = 'D-evocatore-eidolon-L5.json';
const FIX_STREGA = 'D-strega-famiglio-L5.json';
const FIX_NECROMANTE = 'H-necromante-L5.json';
const FIX_INVESTIGATORE = 'utente-test1-investigator-L5.json';

// Le prove storiche cercano le linguette della classica. Le nuove partono senza preferenza.
export const preparaTelefono = (page, nuova) => page.evaluate(defaultUI => {
  if (defaultUI) localStorage.removeItem('pf2e-mobile-ui');
  else localStorage.setItem('pf2e-mobile-ui', 'attuale');
}, !!nuova);

// Percorsi della scheda predefinita. Il controllo aspetta il pannello effettivo dopo ogni scelta.
const DRUIDO = 'O3S1-druido-forma-L12.json';
export const SCHERMATE_TELEFONO = [
  ['offense', 'Colpi', '.weapons-panel'],
  ['actions', 'Azioni', '.actions-panel'],
  ['spells', 'Magia', '.spells-panel', FIX_MAGO],
  ['defense', 'Stato', '.phone-tools'],
  ['more', 'Altro', '.phone-links'],
  ['build', 'Creazione e livelli', '.mobile-level-section'],
  ['skills', 'Abilità', '.skill-dice-btn'],
  ['initiative', 'Iniziativa', '.mobile-wide-button'],
  ['gear', 'Equipaggiamento', '.gear-panel'],
  ['feats', 'Talenti', '.feats-panel'],
  ['about', 'Profilo · Note', '.biography-panel'],
  ['pets', 'Compagni', '.pets-panel', DRUIDO],
  ['form', 'Forma', '.battle-form-title', DRUIDO],
].map(([key, label, panel, fix = FIX_GUERRIERO]) => ({
  nome: `telefono-${key}`, fix, nuova: true, vps: ['mobile', '360'], copre: ['PhoneSheet', 'PhoneVitals'],
  attendi: `.phone-sheet .mobile-tab-${key} ${panel}`,
  async apri(page) {
    const dock = page.locator('.phone-dock');
    const principale = ['offense', 'actions', 'spells', 'defense', 'more'].includes(key);
    if (!principale) await dock.getByRole('button', { name: 'Altro', exact: true }).click({ timeout: 8000 });
    const menu = principale ? dock : page.locator('.phone-links');
    await menu.getByRole('button', { name: label, exact: true }).click({ timeout: 8000 });
  },
}));

const SCHERMATE_BASE = [
  { nome: 'home',            url: '/' },
  { nome: 'personaggi',      url: '/characters' },
  { nome: 'difesa',          fix: FIX_GUERRIERO, tab: { d: /^Difesa$/i, m: /^Difesa$/i } },
  { nome: 'attacchi',        fix: FIX_GUERRIERO, tab: { d: /^Armi$/i, m: /^Attacco$/i } },
  { nome: 'incantesimi',     fix: FIX_MAGO,      tab: { d: /^Incantesimi$/i, m: /^Incantesimi$/i } },
  { nome: 'talenti',         fix: FIX_GUERRIERO, tab: { d: /^Talenti$/i, m: /^Talenti$/i } },
  { nome: 'equipaggiamento', fix: FIX_GUERRIERO, tab: { d: /^Equipaggiamento$/i, m: /^Equipaggiamento$/i } },
  { nome: 'selettore-talenti', fix: FIX_GUERRIERO, apri: 'selettoreTalenti', scope: '.modal-overlay' },
  { nome: 'dettaglio-oggetto', fix: FIX_GUERRIERO, tab: { d: /^Equipaggiamento$/i, m: /^Equipaggiamento$/i }, apri: 'dettaglioOggetto', scope: '.modal-overlay, .detail-modal' },
  { nome: 'riposo',          fix: FIX_GUERRIERO, tab: { d: null, m: /^Difesa$/i }, apri: 'riposo', scope: '.rest-modal-container' },
  { nome: 'browse-equip',    url: '/browse/equipment' },
  { nome: 'impulsi',         fix: FIX_CINETICISTA, tab: { d: /^Impulsi$/i, m: /^Attacco$/i } },
  // Cancello del fuoco + Colonna Rovente (impulso con tiri a parte: bottoni `.impulse-secondary-roll`, caso B027)
  { nome: 'impulsi-tiri-a-parte', fix: FIX_CINETICISTA, tab: { d: /^Impulsi$/i, m: /^Attacco$/i },
    variante: { chiave: 'impulsi-fuoco', patch: { classSpecializationId: 'PfeDtJBJdUun0THS' },
      aggiungiTalenti: [{ level: 1, source: 'class', planChoiceId: 'kinetic-gate-impulse-2', featId: 'XqtJVBwnxBsSo9Py', slotType: 'impulse' }] } },
];

// Modali di classe (ClassModalHost): `fix` nativa dove esiste una fixture della classe, altrimenti la scheda del Guerriero con
// il classId cambiato (il modale si apre comunque, i dati di classe mancanti mostrano lo stato vuoto).
const CLASSI_MODALE = {
  fighter: FIX_GUERRIERO, kineticist: FIX_CINETICISTA, wizard: FIX_MAGO, summoner: FIX_EVOCATORE,
  witch: FIX_STREGA, necromancer: FIX_NECROMANTE, investigator: FIX_INVESTIGATORE,
};
const CLASSI_EXTRA = ['alchemist', 'animist', 'barbarian', 'champion', 'cleric', 'commander', 'druid', 'exemplar', 'guardian', 'gunslinger',
  'inventor', 'magus', 'monk', 'oracle', 'psychic', 'ranger', 'rogue', 'runesmith', 'sorcerer', 'swashbuckler', 'thaumaturge'];
const modale = (chiave, fix, classe) => ({ nome: `classe-${chiave}`, fix, classe, apri: 'modaleClasse', scope: '.modal-overlay' });

export const SCHERMATE_DEFAULT = [...SCHERMATE_BASE, ...Object.entries(CLASSI_MODALE).map(([k, f]) => modale(k, f, null)), ...SCHERMATE_TELEFONO];
export const SCHERMATE_CLASSI_EXTRA = CLASSI_EXTRA.map(k => modale(k, FIX_GUERRIERO, k));
export const SCHERMATE_TUTTE = [...SCHERMATE_DEFAULT, ...SCHERMATE_CLASSI_EXTRA];

/** Seleziona le schermate: `solo` (nomi), `tutteClassi` aggiunge i modali di tutte le classi. Lancia se un nome è sconosciuto. */
export function selezionaSchermate({ solo, tutteClassi } = {}) {
  const universo = tutteClassi || solo?.some(n => SCHERMATE_CLASSI_EXTRA.some(s => s.nome === n)) ? SCHERMATE_TUTTE : SCHERMATE_DEFAULT;
  if (solo) {
    const ignote = solo.filter(n => !SCHERMATE_TUTTE.some(s => s.nome === n));
    if (ignote.length) throw new Error('Schermate sconosciute: ' + ignote.join(', '));
    return universo.filter(s => solo.includes(s.nome));
  }
  return universo;
}
export const nomiSchermate = () => SCHERMATE_TUTTE.map(s => s.nome).join(', ');

// ---- Stabilizzazione e misura dell'overflow del documento ----
const STILE = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important;text-rendering:geometricPrecision!important;will-change:auto!important}
canvas{visibility:hidden!important}`;

export async function stabilizza(page) {
  await page.addStyleTag({ content: STILE });
  if (process.env.QA_CSS_EXTRA) await page.addStyleTag({ content: process.env.QA_CSS_EXTRA }); // prova del rilevamento: CSS iniettato senza toccare i file
  await page.evaluate(async () => { await Promise.all([...document.fonts].map(f => f.load().catch(() => {}))); await document.fonts.ready; });
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(600);
}

export const misuraOverflow = (page) => page.evaluate(() => {
  // clientWidth e non innerWidth: sul telefono emulato innerWidth si allarga col contenuto che esce, e non uscirebbe più nessuno
  const de = document.documentElement, W = de.clientWidth;
  const doc = de.scrollWidth > de.clientWidth + 1 || document.body.scrollWidth > W + 1;
  const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') return true; } return false; };
  const larghi = [];
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0 || r.right <= W + 1) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.position === 'fixed' && r.left >= W) continue;
    if (clipped(el)) continue;
    larghi.push({ el, r: r.right });
  }
  const overflow = doc || larghi.length > 0;
  // Prima i colpevoli (chi esce e non contiene nessun altro che esce), col loro testo; i contenitori allargati da loro solo contati
  const colpevoli = larghi.filter((a, i) => !larghi[i + 1] || !a.el.contains(larghi[i + 1].el)).sort((a, b) => b.r - a.r);
  const nomi = colpevoli.slice(0, 4).map(({ el, r }) => {
    const testo = String(el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}${testo ? ` «${testo}»` : ''}(${Math.round(r)}>${W})`;
  });
  return { overflow, dettaglio: [...nomi, larghi.length > nomi.length ? `+${larghi.length - nomi.length} altri` : '', doc ? `documento scrollWidth ${de.scrollWidth}>${de.clientWidth}` : ''].filter(Boolean).join('; ') };
});

// ---- Aperture (azioni che portano la schermata nello stato da fotografare). Un'eccezione = "non applicabile" in quel viewport. ----
const clickTab = async (page, re) => { await page.locator('button', { hasText: re }).first().click({ timeout: 8000 }); await page.waitForTimeout(700); };
const APRI = {
  async selettoreTalenti(page) {
    await page.locator('.choice-content, button.mobile-build-choice').filter({ hasText: voce(['builder.classFeat', 'builder.generalFeat']) }).first().click({ timeout: 8000 });
    await page.locator('.modal-overlay .browser-item').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  async dettaglioOggetto(page) {
    await page.evaluate(() => { const s = [...document.querySelectorAll('span')].find(x => /^Scudo di Drago$|^Giacca del Posatoio$/i.test(x.innerText || '') && x.children.length === 0); if (!s) throw new Error('nessun oggetto'); s.click(); });
    await page.locator('.modal-overlay, .detail-modal').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  async riposo(page) {
    await page.getByRole('button', { name: /Riposo/i }).first().click({ timeout: 8000 }); // mobile: bottone nella tab Difesa
    await page.locator('.rest-modal-container').waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  // Desktop: il nome della classe nell'intestazione; mobile: il bottone "Privilegi e scelte di classe" della tab Costruzione.
  async modaleClasse(page, V) {
    if (V.mobile) await page.getByRole('button', { name: /Privilegi e scelte di classe/i }).first().click({ timeout: 8000 });
    else await page.locator('[role="button"][title="Meccaniche di classe"]').first().click({ timeout: 8000 });
    await page.locator('.modal-overlay').first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(900);
  },
};

// ---- Fixture: per i modali di classe senza fixture propria si cambia classId/id del Guerriero ----
function idClasse(nomeIngl) {
  const f = fs.readdirSync(CLASSI_DIR).find(x => x.toLowerCase() === nomeIngl + '.json');
  if (!f) throw new Error('classe non trovata in src/data/pf2e/classes: ' + nomeIngl);
  return JSON.parse(fs.readFileSync(path.join(CLASSI_DIR, f), 'utf8'))._id;
}
// Copia della fixture `base` con id nuovo; `classe` cambia classId, `patch` sovrascrive campi, `aggiungiTalenti` accoda talenti.
function fixtureModificata(work, base, chiave, { classe, patch, aggiungiTalenti } = {}) {
  const j = JSON.parse(fs.readFileSync(FIX(base), 'utf8'));
  const c = Array.isArray(j) ? j[0] : j;
  const copia = { ...c, id: `qa-${chiave}`, name: `QA ${chiave}`, ...(classe ? { classId: idClasse(classe), classSpecializationId: undefined } : {}), ...patch };
  if (aggiungiTalenti) copia.feats = [...(c.feats || []), ...aggiungiTalenti];
  const file = path.join(work, `fixture-${chiave}.json`);
  fs.writeFileSync(file, JSON.stringify(copia));
  return file;
}

/** Apre la scheda e aspetta che mostri testo. Ritorna true se la pagina resta VUOTA (app montata ma niente testo: difetto da
 *  segnalare, non un'attesa da ripetere: per esempio un CSS che nasconde il layout che la logica sta usando). */
async function apriScheda(page, BASE, id, veloce) {
  await page.goto(`${BASE}/sheet/${id}`);
  const ok = () => page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento/.test(t); }, null, { timeout: veloce ? 30000 : 40000 });
  const vuoto = () => page.evaluate(() => (document.querySelector('#root')?.children.length || 0) > 0 && document.body.innerText.trim().length <= 40);
  try { await ok(); } catch (e) {
    if (await vuoto()) return true;
    await page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento/.test(t); }, null, { timeout: 110000 }); // primo caricamento a freddo
  }
  await page.waitForTimeout(1500);
  return false;
}

const chiaveFixture = (s) => s.variante ? `${s.fix}|${s.variante.chiave}` : s.classe ? `${s.fix}|${s.classe}` : s.fix;

/**
 * Giro di navigazione: per ogni viewport apre un Chromium, semina le fixture e porta ogni schermata nello stato richiesto,
 * poi chiama `perSchermata({ page, nome, s, V, vp })`. Lancia lo script dalla radice del repo; i profili e i log vanno in `work`.
 * Un'eccezione nel passaggio di apertura = schermata "non applicabile" in quel viewport (riga `NA`); un'eccezione di `perSchermata`
 * = errore (riga `ERRORE`, contato in `errori`).
 *
 * Campi facoltativi di una schermata (usati da lingua-layout.mjs): `apri` anche come funzione `(page, V)`; `attendi` selettore che
 * deve comparire (prova che la schermata si è aperta davvero); `suffisso` dopo `/sheet/:id`; `vps` larghezze in cui esiste.
 * Agganci: `opzioni` (contesto Playwright), `suPagina(page, { BASE })` una volta per viewport, `prima({ page, s, V, BASE, id })` prima
 * di ogni schermata, `suNonAperta({ page, nome, s, errore })` quando l'apertura fallisce.
 *
 * `paralleli` (predefinito 1: in fila) = quante larghezze insieme, ognuna col suo Chromium e il suo profilo. Dentro una larghezza
 * le schermate restano in fila; esiti e righe di `log` escono nell'ordine di `vps`. Chi lo alza deve tenere per pagina lo stato dei
 * suoi agganci, e rimettere in ordine ciò che raccoglie in `perSchermata`.
 */
export async function eseguiGiro({ work, vps, schermate, perSchermata, log = console.log, opzioni, suPagina, prima, suNonAperta, paralleli = 1 }) {
  fs.mkdirSync(work, { recursive: true });
  process.chdir(work); // lib.mjs mette profili e shots nella cartella corrente: va importata DOPO il chdir
  const { launch, ready, seed, sheet, done, PORT } = await import(pathToFileURL(path.join(HERE, 'lib.mjs')).href);
  const BASE = `http://localhost:${PORT}`;
  const parti = await inParallelo(vps, paralleli, async (vp, log) => {
    const esiti = { ok: [], na: [], errori: [], motivi: {} };
    const V = VIEWPORTS[vp];
    const { ctx, page, logs } = await launch({ mobile: V.touch, profile: `layout-${vp}`, fresh: true, opzioni });
    try {
      await page.setViewportSize({ width: V.w, height: V.h });
      if (suPagina) await suPagina(page, { BASE });
      await ready(page, BASE);
      const ids = {};
      let vuoteViste = 0; // schede che caricano ma restano vuote a questa larghezza: le successive si riconoscono più in fretta
      for (const s of schermate) {
        if (!s.fix || (s.vps && !s.vps.includes(vp))) continue;
        const chiave = chiaveFixture(s);
        if (ids[chiave]) continue;
        const file = s.classe || s.variante ? fixtureModificata(work, s.fix, s.variante?.chiave || `classe-${s.classe}`, { classe: s.classe, ...s.variante }) : FIX(s.fix);
        ids[chiave] = (await seed(page, file))[0];
      }
      for (const s of schermate) {
        if (s.vps && !s.vps.includes(vp)) continue;
        const nome = `${s.nome}@${V.w}`;
        const ts = Date.now();
        let vuota = false;
        try {
          const id = s.fix ? ids[chiaveFixture(s)] : undefined;
          if (prima) await prima({ page, s, V, BASE, id });
          if (V.mobile && s.fix) await preparaTelefono(page, s.nuova);
          if (s.fix && !s.url) vuota = await apriScheda(page, BASE, id + (s.suffisso || ''), vuoteViste > 0); else await ready(page, BASE + s.url);
          if (vuota) vuoteViste++;
          else {
            if (s.tab?.[V.mobile ? 'm' : 'd']) await clickTab(page, s.tab[V.mobile ? 'm' : 'd']);
            if (s.apri) await (typeof s.apri === 'function' ? s.apri(page, V) : APRI[s.apri](page, V));
            if (s.attendi) await page.locator(s.attendi).filter({ visible: true }).first().waitFor({ timeout: 20000 });
          }
          await stabilizza(page);
        } catch (e) {
          esiti.na.push(nome);
          esiti.motivi[nome] = String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 300);
          log(`${nome.padEnd(32)} NA (non applicabile): ${String(e.message).split('\n')[0].slice(0, 120)}`);
          if (suNonAperta) await suNonAperta({ page, nome, s, errore: e }).catch(() => {});
          try { await page.keyboard.press('Escape'); } catch {}
          continue;
        }
        try {
          const extra = await perSchermata({ page, nome, s, V, vp, ms: () => ((Date.now() - ts) / 1000).toFixed(1), vuota });
          esiti.ok.push(nome);
          if (extra) log(extra);
        } catch (e) {
          esiti.errori.push(nome);
          esiti.motivi[nome] = String(e.message).split('\n')[0].slice(0, 300);
          log(`${nome.padEnd(32)} ERRORE: ${String(e.message).split('\n')[0].slice(0, 160)}`);
        }
      }
    } finally { await done(ctx, logs, 'layout-' + vp); }
    return esiti;
  }, log);
  return {
    ok: parti.flatMap((p) => p.ok), na: parti.flatMap((p) => p.na), errori: parti.flatMap((p) => p.errori),
    motivi: Object.assign({}, ...parti.map((p) => p.motivi)),
  };
}
