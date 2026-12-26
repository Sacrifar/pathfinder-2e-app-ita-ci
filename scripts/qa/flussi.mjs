// K14: flussi interi automatici (i percorsi che finora faceva solo il QA nel browser). Da lanciare prima di un deploy insieme a
// qa:lingua-layout. Vedi docs/QA-PLAYBOOK.md, «Flussi interi».
//
//   npm run qa:flussi [-- --solo a,b] [--vp 1440,375] [--aggiorna | --abbassa] [--out cartella] [--senza-build]
//                      [--riusa-build] [--paralleli 1|2|3] [--elenco]
//
// Stesso ambiente di qa:lingua-layout (ambiente-qa.mjs): build di produzione in cartella temporanea con la sessione finta,
// `vite preview` su porta libera, niente login e niente cloud, al massimo 3 percorsi insieme (--paralleli 1 = uno alla volta),
// ognuno col suo Chromium e un profilo nuovo: memoria del browser e sessione finta non sono condivise. --riusa-build usa la build
// di QA dell'ultimo giro (anche di qa:lingua-layout) solo se i sorgenti sono gli stessi.
// Due modi: normale, e completo con AUDIT_FULL=1 (più larghezze o più casi in alcuni percorsi). Nei percorsi `perModo` i casi
// dell'elenco sono per modo ({normale, completa}) e ogni giro tocca solo i suoi (flussi/elenco.mjs).
// Uscita: 0 = tutti i percorsi arrivati in fondo e risultato UGUALE all'elenco noto; 1 = rilievo nuovo, casi diversi (di più o
// di meno), rilievo risolto da togliere, numero di attese diverso, percorso interrotto; 2 = uso errato o ambiente non pronto.
// L'elenco noto è docs/audit/flussi-noti.json. Con --abbassa i risolti e i ridotti si tolgono e non fanno uscire con 1.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, TMP, OPZIONI_BROWSER, stato, richiediPlaywright, preparaUscita, fermaSeInterrotto, avviaQa } from './ambiente-qa.mjs';
import { VIEWPORTS, VP_BASE, risolviViewport } from './layout-schermate.mjs';
import { FLUSSI } from './flussi/indice.mjs';
import { creaContesto } from './flussi/motore.mjs';
import { confronta, aggiorna, abbassa, converti, vociMalformate } from './flussi/elenco.mjs';
import { inParallelo, leggiParalleli } from './parallelo.mjs';

const PARALLELI = 3; // percorsi insieme: il tetto, e il predefinito
const NOTI = path.join(REPO, 'docs', 'audit', 'flussi-noti.json');
const INFO = 'Elenco noto di `npm run qa:flussi` (cricchetto esatto). `voci`: attese non rispettate oggi, NON corrette (chiave flusso@larghezza|passo|attesa; n = casi che la violano; es = che cosa si è visto; nota facoltativa, resta con --aggiorna). Nei percorsi che provano più cose con AUDIT_FULL=1 n è {normale, completa} e ogni giro tocca solo il suo modo (un modo assente = atteso zero). Il giro è rosso se i casi sono diversi, anche in meno o a zero (difetto corretto: --abbassa, in tutti e due i modi). `attese`: quante attese valuta ogni percorso, uguali nei due modi: un numero diverso è rosso (un controllo non si perde in silenzio). `soloCompleti`: i percorso@larghezza che girano solo con AUDIT_FULL=1 (derivato dalle definizioni dei percorsi). I percorsi interrotti non entrano mai. Non scrivere voci a mano: --aggiorna sui percorsi interessati.';
const MODO = process.env.AUDIT_FULL === '1' ? 'completa' : 'normale';
const perModo = new Set(FLUSSI.filter((f) => f.perModo).map((f) => f.nome));
const soloCompleti = FLUSSI.flatMap((f) => (f.vpsCompleti || []).filter((v) => !(f.vps || VP_BASE).includes(v)).map((v) => `${f.nome}@${VIEWPORTS[v].w}`)).sort();

const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k);
const arg = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const uso = (msg) => { console.error((msg ? msg + '\n\n' : '') + 'Uso: npm run qa:flussi [-- --solo a,b] [--vp 1440,375] [--aggiorna|--abbassa] [--out cartella] [--senza-build|--riusa-build] [--paralleli 1|2|3] [--elenco]'); process.exit(2); };
const OPZIONI = ['--solo', '--vp', '--aggiorna', '--abbassa', '--out', '--senza-build', '--riusa-build', '--paralleli', '--elenco'];
const ignote = argv.filter((a) => a.startsWith('--') && !OPZIONI.includes(a));
if (ignote.length) uso('Opzioni sconosciute: ' + ignote.join(', '));
if (flag('aggiorna') && flag('abbassa')) uso('--aggiorna e --abbassa si escludono');
if (flag('senza-build') && flag('riusa-build')) uso('--senza-build e --riusa-build si escludono');
const paralleli = leggiParalleli(flag('paralleli') ? arg('paralleli') ?? '' : undefined, PARALLELI, PARALLELI);
if (paralleli === null) uso(`--paralleli: da 1 a ${PARALLELI}`);
const larghezze = (f) => (MODO === 'completa' && f.vpsCompleti) || f.vps || VP_BASE;
if (flag('elenco')) {
  console.log(`Modo ${MODO}${MODO === 'normale' ? ' (con AUDIT_FULL=1: completo)' : ''}`);
  for (const f of FLUSSI) console.log(`${f.nome.padEnd(16)} ${larghezze(f).map((v) => VIEWPORTS[v].w).join('/').padEnd(10)} ${f.titolo}`);
  process.exit(0);
}
const solo = arg('solo')?.split(',').map((s) => s.trim()).filter(Boolean);
if (solo) { const x = solo.filter((n) => !FLUSSI.some((f) => f.nome === n)); if (x.length) uso('Percorsi sconosciuti: ' + x.join(', ') + ' (--elenco per i nomi)'); }
let vps;
try { vps = risolviViewport(arg('vp'), VP_BASE); } catch (e) { uso(e.message); }
if (vps.some((v) => !VP_BASE.includes(v))) uso('Solo 1440 e 375');
const scelti = FLUSSI.filter((f) => !solo || solo.includes(f.nome));

const OUT = path.resolve(arg('out') || path.join(TMP, 'report-flussi'));
richiediPlaywright();
const leggiNoti = () => { try { return JSON.parse(fs.readFileSync(NOTI, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { voci: {}, attese: {} }; throw e; } };
const noti = leggiNoti();
// Un percorso diventato perModo (o che non lo è più): solo --aggiorna converte le sue voci; il file si riscrive a fine giro
if (flag('aggiorna')) {
  const c = converti(noti.voci, MODO, perModo);
  noti.voci = c.voci;
  if (c.convertite.length) console.log(`«n» convertito al formato del percorso in ${c.convertite.length} voci:\n  ${c.convertite.join('\n  ')}`);
}
const malformate = vociMalformate(noti.voci, perModo);
if (malformate.length) {
  const siConverte = !flag('aggiorna') && !vociMalformate(converti(noti.voci, MODO, perModo).voci, perModo).length;
  console.error(`Elenco noto: «n» non va col percorso (numero, o {normale, completa} nei percorsi per modo):\n  ${malformate.join('\n  ')}`);
  console.error(siConverte
    ? 'Un percorso è diventato (o non è più) perModo: lancia con --aggiorna, che converte tutte queste voci.'
    : 'Qui «n» non è in nessuna delle due forme (un intero maggiore di zero, o {normale, completa}): --aggiorna non lo converte, va corretto nel file.');
  process.exit(2);
}
// `--out` è una cartella scelta da chi lancia: si tolgono solo i file che il comando scrive
fs.mkdirSync(path.join(OUT, 'interrotti'), { recursive: true });
fs.rmSync(path.join(OUT, 'riassunto.md'), { force: true });
for (const f of fs.readdirSync(path.join(OUT, 'interrotti'))) if (/@\d+\.png$/.test(f)) fs.rmSync(path.join(OUT, 'interrotti', f), { force: true });
const t0 = Date.now();

preparaUscita();
const { server } = await avviaQa({ senzaBuild: flag('senza-build'), riusaBuild: flag('riusa-build') });
const lavoro = path.join(TMP, '_flussi');
fs.mkdirSync(lavoro, { recursive: true });
process.chdir(lavoro); // lib.mjs mette profili e console.log nella cartella corrente: va importata dopo
const lib = await import(pathToFileURL(path.join(REPO, 'scripts', 'qa', 'lib.mjs')).href);
console.log(`Anteprima su ${lib.BASE} - ${scelti.length} percorsi${paralleli > 1 ? `, ${paralleli} insieme (le righe escono nell'ordine dei percorsi)` : ''}.`);

const compiti = scelti.flatMap((flusso) => vps.filter((v) => larghezze(flusso).includes(v)).map((vp) => ({ flusso, vp })));
let eseguiti = []; // { nome, passi, attese, rilievi, interrotto, secondi }, nell'ordine di `compiti` (non di arrivo)
try {
  eseguiti = await inParallelo(compiti, paralleli, async ({ flusso, vp }, log) => {
    await fermaSeInterrotto();
    const V = VIEWPORTS[vp];
    const da = Date.now();
    // profilo nuovo per ogni percorso: `--solo` e il giro intero vedono la stessa cosa. L'orario NON si ferma: iniziativa e
    // registro dei tiri ordinano e puliscono per orario
    const { ctx, page, logs } = await lib.launch({ mobile: V.touch, profile: `flussi-${flusso.nome}-${vp}`, fresh: true, opzioni: OPZIONI_BROWSER });
    stato.contesti.add(ctx);
    let t;
    let interrotto = null;
    try {
      await page.setViewportSize({ width: V.w, height: V.h });
      page.setDefaultTimeout(30000);
      t = creaContesto({ page, lib, repo: REPO, flusso, V, vp });
      await lib.ready(page, lib.BASE);
      await flusso.esegui(t);
    } catch (e) {
      interrotto = `passo «${t?.passoCorrente || 'avvio'}»: ${String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 320)}`;
      await page.screenshot({ path: path.join(OUT, 'interrotti', `${flusso.nome}@${V.w}.png`) }).catch(() => {});
    } finally {
      await lib.done(ctx, logs, `flussi-${flusso.nome}-${vp}`).catch(() => {});
      stato.contesti.delete(ctx);
    }
    const r = { nome: `${flusso.nome}@${V.w}`, passi: t?.passi || [], attese: t?.attese || 0, rilievi: t?.rilievi || new Map(), interrotto, secondi: Math.round((Date.now() - da) / 1000) };
    log(`${r.nome.padEnd(24)} ${interrotto ? 'INTERROTTO' : 'completo'} ${r.secondi}s | ${r.passi.length} passi, ${r.attese} attese, ${r.rilievi.size} non rispettate${interrotto ? `\n    ${interrotto}` : ''}`);
    return r;
  });
} finally {
  await server.chiudi();
}
// Un segnale durante l'ultimo percorso (o subito dopo) non deve arrivare al confronto: né uscita 0/1, né elenco riscritto
await fermaSeInterrotto();

// ---- Confronto con l'elenco noto ----
const interi = eseguiti.filter((r) => !r.interrotto);
// i rilievi di un percorso interrotto contano per il rosso (si vedono), ma non toccano l'elenco
const diInterrotti = eseguiti.filter((r) => r.interrotto).flatMap((r) => [...r.rilievi]);
const { attuali, nuove, aumentate, ridotte, risolte, atteseDiverse } = confronta({ noti, interi, diInterrotti, modo: MODO, perModo });
// il campo che dice quali percorso@larghezza sono solo del giro completo deve seguire le definizioni (lo legge obsidian:esporta)
const soloCompletiSuperati = JSON.stringify(noti.soloCompleti) !== JSON.stringify(soloCompleti);

function scrivi({ voci, attese }) {
  const righe = (o) => Object.keys(o).sort().map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(',\n');
  fs.writeFileSync(NOTI, `{\n  "_info": ${JSON.stringify(INFO)},\n  "soloCompleti": ${JSON.stringify(soloCompleti)},\n  "attese": {\n${righe(attese)}\n  },\n  "voci": {\n${righe(voci)}\n  }\n}\n`);
}
if (flag('aggiorna')) {
  const nuovo = aggiorna({ noti, interi, modo: MODO, perModo });
  scrivi(nuovo);
  console.log(`\nElenco noto aggiornato (modo ${MODO}): ${Object.keys(nuovo.voci).length} voci (i percorsi interrotti non entrano).`);
} else if (flag('abbassa')) {
  const nuovo = abbassa({ noti, interi, modo: MODO, perModo });
  scrivi(nuovo);
  console.log(`\nElenco noto abbassato (modo ${MODO}): ${Object.keys(nuovo.voci).length} voci (erano ${Object.keys(noti.voci).length}).`);
}

// ---- Riassunto ----
const interrotti = eseguiti.filter((r) => r.interrotto);
// confronto esatto: anche un difetto corretto (o con meno casi) è rosso, finché l'elenco non lo dice (--abbassa lo fa subito)
const scrive = flag('aggiorna') || flag('abbassa');
const regressioni = flag('aggiorna') ? 0 : nuove.length + aumentate.length + atteseDiverse.length + (flag('abbassa') ? 0 : risolte.length + ridotte.length) + (!scrive && soloCompletiSuperati ? 1 : 0);
const rosso = regressioni > 0 || interrotti.length > 0 || !eseguiti.length;
const sezione = (titolo, righe) => (righe.length ? ['', `## ${titolo} (${righe.length})`, '', ...righe.map((r) => '- ' + r)] : []);
// `prima` = i casi che l'elenco si aspetta in questo modo
const voce = ([k, v, prima]) => `${k}${prima ? ` n=${prima}->${v.n}` : v.n > 1 ? ` n=${v.n}` : ''}${!prima && noti.voci[k] && !flag('aggiorna') ? ' (in elenco solo per l\'altro modo)' : ''} - ${v.es}`;
const testo = [
  '# QA dei flussi', '',
  `**Esito: ${rosso ? 'ROSSO (uscita 1)' : 'VERDE (uscita 0)'}** - modo ${MODO}, ${eseguiti.length} percorsi@larghezza, ${interrotti.length} interrotti. Durata ${Math.round((Date.now() - t0) / 1000)} s.`, '',
  '| percorso | passi | attese | non rispettate | secondi |', '|---|---|---|---|---|',
  ...eseguiti.map((r) => `| ${r.nome}${r.interrotto ? ' (INTERROTTO)' : ''} | ${r.passi.length} | ${r.attese} | ${r.rilievi.size} | ${r.secondi} |`),
  ...sezione('Percorsi interrotti', interrotti.map((r) => `${r.nome}: ${r.interrotto}`)),
  ...(flag('aggiorna') ? [] : sezione('Numero di attese diverso dall\'elenco (--aggiorna sui percorsi cambiati apposta)', atteseDiverse)),
  ...(flag('aggiorna') ? sezione('Attese non rispettate (in elenco)', Object.entries(attuali).map(voce)) : [...sezione('Rilievi nuovi', nuove.map(voce)), ...sezione('Rilievi con più casi', aumentate.map(voce))]),
  ...sezione('Risolti (si tolgono con --abbassa)', risolte),
  ...sezione('Ridotti (si abbassano con --abbassa)', ridotte.map(([k, v, prima]) => `${k} n=${prima}->${v.n}`)),
  ...(!scrive && soloCompletiSuperati ? sezione('Campo «soloCompleti» dell\'elenco non aggiornato (--aggiorna o --abbassa)', [`nelle definizioni: ${JSON.stringify(soloCompleti)}; in elenco: ${JSON.stringify(noti.soloCompleti ?? null)}`]) : []),
];
fs.writeFileSync(path.join(OUT, 'riassunto.md'), testo.join('\n') + '\n');
console.log('\n' + testo.join('\n'));
console.log(`\nRiassunto: ${path.join(OUT, 'riassunto.md')}`);
process.exit(rosso ? 1 : 0);
