// Controlli assoluti di layout (K7): per ogni schermata e viewport cerca difetti, non differenze. Vedi docs/QA-PLAYBOOK.md,
// sezione "Controlli di layout". Tipi di segnalazione e soglie: layout-controlli.mjs.
//
//   node scripts/qa/layout.mjs [--solo a,b] [--vp desktop,1280,1024,768,mobile,360|tutti] [--tutte-classi]
//        [--out <cartella>] [--aggiorna | --abbassa] [--senza-baseline]
//
// Senza opzioni: tutte le schermate (modali di classe inclusi) a tutti i 6 viewport. Il risultato (dopo la whitelist) è confrontato
// con docs/audit/layout-baseline.json (ratchet): esce con 1 se compare una voce nuova o una voce aumenta; il resto è elenco.
//   --aggiorna   scrive nella baseline lo stato attuale delle schermate/viewport eseguiti (primo giro, o difetto accettato: motivarlo nel commit)
//   --abbassa    rimuove/abbassa dalla baseline solo le voci migliorate (non aggiunge né alza mai)
//   --senza-baseline   solo il report, nessun confronto (per le prove con QA_CSS_EXTRA)
// Whitelist (voluto, con motivo): scripts/qa/layout-whitelist.json. Variabili: QA_PORT, QA_PLAYWRIGHT_DIR, QA_CHROMIUM_EXE,
// QA_OUT_DIR (report in <QA_OUT_DIR|tmp/pf2e-scatti>/layout-report), QA_CSS_EXTRA (CSS iniettato in ogni pagina: prova di rilevamento).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIEWPORTS, VP_TUTTI, risolviViewport, selezionaSchermate, nomiSchermate, eseguiGiro, misuraOverflow } from './layout-schermate.mjs';
import { analizzaPagina } from './layout-controlli.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASELINE = path.join(HERE, '..', '..', 'docs', 'audit', 'layout-baseline.json');
const WHITELIST = path.join(HERE, 'layout-whitelist.json');
const SOGLIE = { bersaglio: 24, fontPx: 11, contrastoNormale: 4.5, contrastoGrande: 3 };

const rest = process.argv.slice(2);
const arg = (k) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
const flag = (k) => rest.includes('--' + k);
const usage = (msg) => { if (msg) console.error(msg + '\n'); console.error('Uso: node scripts/qa/layout.mjs [--solo a,b] [--vp ...|tutti] [--tutte-classi] [--out dir] [--aggiorna|--abbassa] [--senza-baseline]\nSchermate: ' + nomiSchermate()); process.exit(2); };
if (flag('aggiorna') && flag('abbassa')) usage('--aggiorna e --abbassa si escludono');
let schermate, vps;
try {
  const solo = arg('solo')?.split(',').map(s => s.trim()).filter(Boolean);
  schermate = selezionaSchermate({ solo, tutteClassi: flag('tutte-classi') });
  vps = risolviViewport(arg('vp'), VP_TUTTI);
} catch (e) { usage(e.message); }

const OUT = path.resolve(arg('out') || path.join(process.env.QA_OUT_DIR || path.join(os.tmpdir(), 'pf2e-scatti'), 'layout-report'));
fs.mkdirSync(OUT, { recursive: true });
const readJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; } };

// ---- Whitelist ----
const whitelist = (readJson(WHITELIST, { voci: [] }).voci || []).map(v => ({ ...v, reTipo: v.tipo === '*' || !v.tipo ? null : new RegExp(`^(${v.tipo})$`), reSel: new RegExp(v.sel), reScherm: v.schermata ? new RegExp(v.schermata) : null }));
for (const v of whitelist) if (!v.motivo || String(v.motivo).trim().length < 10) { console.error('Whitelist: ogni voce vuole un motivo (>= 10 caratteri): ' + JSON.stringify({ tipo: v.tipo, sel: v.sel })); process.exit(2); }
const inWhitelist = (nome, f) => whitelist.some(v => (!v.reTipo || v.reTipo.test(f.tipo)) && v.reSel.test(f.sel) && (!v.reScherm || v.reScherm.test(nome)));

// ---- Giro ----
const trovati = {}; // nome@w -> voci aggregate
const t0 = Date.now();
const esiti = await eseguiGiro({
  work: path.join(OUT, '_work'), vps, schermate,
  async perSchermata({ page, nome, s, V, ms, vuota }) {
    // Scheda caricata ma senza testo (es. un CSS che nasconde `.desktop-layout` a una larghezza in cui il JS resta su desktop)
    const grezzi = vuota ? [{ tipo: 'schermata-vuota', gravita: 'alta', sel: 'body', testo: '', dettaglio: 'app montata ma nessun testo visibile' }]
      : await page.evaluate(analizzaPagina, { scopeSel: s.apri ? s.scope : null, touch: V.touch, soglie: SOGLIE });
    const ov = vuota ? { overflow: false } : await misuraOverflow(page);
    if (ov.overflow) grezzi.push({ tipo: 'overflow-documento', gravita: 'alta', sel: 'documento', testo: '', dettaglio: ov.dettaglio });
    const agg = new Map();
    for (const f of grezzi) {
      if (inWhitelist(nome, f)) continue;
      const k = `${f.tipo}|${f.sel}`;
      const e = agg.get(k) || { tipo: f.tipo, gravita: f.gravita, sel: f.sel, n: 0, esempio: f.testo, dettaglio: f.dettaglio };
      e.n++; agg.set(k, e);
    }
    trovati[nome] = [...agg.values()].sort((a, b) => (a.tipo + a.sel).localeCompare(b.tipo + b.sel));
    const alte = trovati[nome].filter(v => v.gravita === 'alta').length;
    return `${nome.padEnd(32)} ok ${ms()}s | ${trovati[nome].length} voci (${grezzi.length} elementi), ${alte} alte`;
  },
});

// ---- Chiavi, confronto con la baseline ----
const attuali = {};
for (const [nome, voci] of Object.entries(trovati)) for (const v of voci) attuali[`${nome}|${v.tipo}|${v.sel}`] = { n: v.n, gravita: v.gravita };
const base = readJson(BASELINE, { voci: {} });
const eseguiti = new Set(Object.keys(trovati));
const inAmbito = (k) => eseguiti.has(k.slice(0, k.indexOf('|')));
const nuove = [], aumentate = [], risolte = [], ridotte = [];
if (!flag('senza-baseline')) {
  for (const [k, v] of Object.entries(attuali)) {
    const b = base.voci[k];
    if (!b) nuove.push([k, v]); else if (v.n > b.n) aumentate.push([k, v, b]); else if (v.n < b.n) ridotte.push([k, v, b]);
  }
  for (const [k, b] of Object.entries(base.voci)) if (inAmbito(k) && !attuali[k]) risolte.push([k, b]);
}

// ---- Report completo (json + md) ----
fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ soglie: SOGLIE, viewport: vps, trovati, na: esiti.na, errori: esiti.errori }, null, 1));
const ordine = { alta: 0, media: 1, bassa: 2 };
const righe = [];
for (const [nome, voci] of Object.entries(trovati)) for (const v of voci) righe.push({ nome, ...v });
righe.sort((a, b) => ordine[a.gravita] - ordine[b.gravita] || a.tipo.localeCompare(b.tipo) || a.nome.localeCompare(b.nome) || a.sel.localeCompare(b.sel));
const md = ['# Controlli di layout', '', `Viewport: ${vps.map(v => VIEWPORTS[v].w).join(', ')}. Schermate analizzate: ${esiti.ok.length}; non applicabili: ${esiti.na.length}; errori: ${esiti.errori.length}.`, '',
  '| gravità | tipo | schermata@vp | elemento | n | dettaglio | testo |', '|---|---|---|---|---|---|---|',
  ...righe.map(r => `| ${r.gravita} | ${r.tipo} | ${r.nome} | \`${r.sel}\` | ${r.n} | ${String(r.dettaglio).replace(/\|/g, '/')} | ${String(r.esempio).replace(/\|/g, '/')} |`)];
fs.writeFileSync(path.join(OUT, 'layout.md'), md.join('\n') + '\n');

// ---- Baseline (--aggiorna / --abbassa) ----
function scriviBaseline(voci) {
  const chiavi = Object.keys(voci).sort();
  const corpo = chiavi.map(k => `    ${JSON.stringify(k)}: ${JSON.stringify(voci[k])}`).join(',\n');
  const testa = {
    _info: 'Ratchet dei controlli di layout (scripts/qa/layout.mjs): ogni voce è schermata@larghezza|tipo|elemento con il numero di elementi (n). Una voce nuova o un n più alto fa fallire il controllo; si abbassa con --abbassa quando un difetto viene corretto. Difetti voluti: scripts/qa/layout-whitelist.json.',
    soglie: SOGLIE,
  };
  fs.writeFileSync(BASELINE, `{\n  "_info": ${JSON.stringify(testa._info)},\n  "soglie": ${JSON.stringify(testa.soglie)},\n  "voci": {\n${corpo}\n  }\n}\n`);
}
if (flag('aggiorna')) {
  const voci = Object.fromEntries(Object.entries(base.voci).filter(([k]) => !inAmbito(k)));
  Object.assign(voci, attuali);
  scriviBaseline(voci);
  console.log(`\nBaseline aggiornata: ${Object.keys(voci).length} voci in ${BASELINE}`);
} else if (flag('abbassa')) {
  const voci = {};
  for (const [k, b] of Object.entries(base.voci)) {
    if (!inAmbito(k)) { voci[k] = b; continue; }
    const a = attuali[k];
    if (a) voci[k] = { n: Math.min(a.n, b.n), gravita: b.gravita };
  }
  scriviBaseline(voci);
  console.log(`\nBaseline abbassata: ${Object.keys(voci).length} voci (erano ${Object.keys(base.voci).length})`);
}

// ---- Sintesi ----
const perTipo = {};
for (const r of righe) { perTipo[r.tipo] = perTipo[r.tipo] || { voci: 0, el: 0 }; perTipo[r.tipo].voci++; perTipo[r.tipo].el += r.n; }
console.log(`\n== Sintesi (${((Date.now() - t0) / 1000).toFixed(0)}s): ${esiti.ok.length} schermate analizzate, ${esiti.na.length} non applicabili, ${esiti.errori.length} errori di script ==`);
for (const [t, v] of Object.entries(perTipo).sort()) console.log(`  ${t.padEnd(20)} ${String(v.voci).padStart(4)} voci, ${String(v.el).padStart(5)} elementi`);
if (esiti.na.length) console.log('Non applicabili: ' + esiti.na.join(', '));
if (!flag('senza-baseline') && !flag('aggiorna') && !flag('abbassa')) {
  const stampa = (titolo, lista, fmt) => { if (!lista.length) return; console.log(`\n${titolo} (${lista.length}):`); for (const x of lista.slice(0, 60)) console.log('  ' + fmt(x)); if (lista.length > 60) console.log(`  … e altre ${lista.length - 60} (vedi ${path.join(OUT, 'layout.md')})`); };
  stampa('NUOVE rispetto alla baseline', nuove, ([k, v]) => `[${v.gravita}] ${k} n=${v.n}`);
  stampa('AUMENTATE rispetto alla baseline', aumentate, ([k, v, b]) => `[${v.gravita}] ${k} n=${b.n}->${v.n}`);
  stampa('Risolte (abbassa la baseline con --abbassa)', risolte, ([k, b]) => `${k} (era n=${b.n})`);
  stampa('Ridotte (abbassa la baseline con --abbassa)', ridotte, ([k, v, b]) => `${k} n=${b.n}->${v.n}`);
  console.log(`\nBaseline: ${nuove.length} nuove, ${aumentate.length} aumentate, ${risolte.length} risolte, ${ridotte.length} ridotte. Report: ${OUT}`);
}
const regressioni = flag('aggiorna') || flag('abbassa') ? 0 : nuove.length + aumentate.length;
process.exit(esiti.errori.length || regressioni ? 1 : 0);
