// QA di layout e lingua in un comando solo, da lanciare prima di un deploy. Vedi docs/QA-PLAYBOOK.md, «Lingua e layout in un
// comando».
//
//   npm run qa:lingua-layout [-- --solo a,b] [--vp 1440,768,375] [--aggiorna | --abbassa] [--out cartella] [--senza-build]
//                              [--riusa-build] [--paralleli 1|2|3] [--elenco]
//
// Fa da sé: build di produzione in una cartella temporanea (mai `dist/`) con la sessione remota finta (niente login, niente
// cloud), `vite preview` su una porta libera, tutte le schermate di lingua-layout-schermate.mjs a 1440x900 e 375x812 in italiano,
// le principali anche a 768x1024 (le larghezze insieme, un Chromium ciascuna; dentro una larghezza le schermate vanno in fila),
// prove sintetiche dei controlli (lingua-layout-prove.mjs), controlli di layout e di lingua, poi il passo «avvisi» (avvisi.mjs: gli avvisi fissi non coprono comandi; IT ed EN, anche a 768), confronto con
// docs/audit/lingua-layout-noti.json (cricchetto), riassunto in <out>/riassunto.md, chiusura del server.
//
// Uscita: 0 = niente di nuovo e tutte le schermate aperte; 1 = voci nuove o aumentate, schermate non aperte, errori del giro;
// 2 = uso errato o ambiente non pronto.
//   --aggiorna     riscrive nell'elenco noto lo stato delle schermate eseguite (difetto accettato: dirlo nel commit)
//   --abbassa      toglie o abbassa solo le voci migliorate (non aggiunge mai)
//   --senza-build  riusa la build dell'ultimo giro (solo per lavorare sullo strumento: NON vede le modifiche al codice)
//   --riusa-build  riusa la build di QA dell'ultimo giro (anche di qa:flussi) solo se i sorgenti sono gli stessi, se no la rifà
//   --paralleli 1  una larghezza alla volta (predefinito 3; il passo «avvisi» non ne usa mai più di 2)
// Variabili: QA_PLAYWRIGHT_DIR (cartella con node_modules/playwright; se manca si prova ~/.pf2e-qa), QA_CHROMIUM_EXE.
import fs from 'node:fs';
import path from 'node:path';
import { VIEWPORTS, risolviViewport, eseguiGiro } from './layout-schermate.mjs';
import { controllaLayout } from './lingua-layout-controlli.mjs';
import { PROVE, provaControlli } from './lingua-layout-prove.mjs';
import { raccogli } from './lingua-raccolta.mjs';
import { analizza, caricaWhitelist } from './lingua-regole.mjs';
import { CATALOGO, NON_MONTATI, VP_GIRO } from './lingua-layout-schermate.mjs';
import { QUANDO, memoriaSessione, scenaGM, scenaGiocatore } from './sessione-finta.mjs';
import { REPO, TMP, OPZIONI_BROWSER, stato, richiediPlaywright, preparaUscita, fermaSeInterrotto, avviaQa } from './ambiente-qa.mjs';
import { leggiParalleli } from './parallelo.mjs';
import { blocchiAvvisi } from './avvisi-matrice.mjs';

const HERE = path.join(REPO, 'scripts', 'qa');
const NOTI = path.join(REPO, 'docs', 'audit', 'lingua-layout-noti.json');
const INFO = 'Elenco noto di `npm run qa:lingua-layout` (cricchetto): difetti di layout e di lingua presenti oggi, NON corretti. Chiave: schermata@larghezza|tipo|elemento (per la lingua: |lingua-regola|testo); n = casi (elementi, o punti dello schermo con quella stringa), g = gravità, es = esempio, nota = facoltativa (resta con --aggiorna). Una voce nuova o un n più alto fa uscire il comando con 1; quando un difetto è corretto si abbassa con --abbassa. Non scrivere voci a mano: si usa --aggiorna sulle schermate interessate.';
const ORDINE = { alta: 0, media: 1, bassa: 2 };
const GRAVITA_LINGUA = { grezzo: 'alta', 'inglese-funzionale': 'media', 'sigla-inglese': 'media' };
const LINGUA_BASSA = [/span\.deity-name\b/]; // punti dello schermo dove una stringa non tradotta pesa meno (nomi di pantheon)
const SCHEDE_MODALE = '.modal-overlay [class$="-tabs"] button, .modal-overlay [role=tab]';
// Esclusioni della lingua solo di questo comando (la whitelist condivisa con lingua.mjs resta com'è). Ognuna col motivo.
const NON_LINGUA = [
  // titoli dei manuali («Pathfinder #146: Cult of Cinders», «Fonte: Pathfinder Monster Core»): nomi propri, non si traducono
  { testo: /^(Fonte: )?Pathfinder\b/ },
  // nomi delle creature nell'archivio e nel selettore delle evocazioni: arrivano in inglese dai dati Foundry (migliaia di voci,
  // cambiano a ogni aggiornamento)
  { selettore: /span\.gm-creature-name\b/ },
  { selettore: /button\.browser-item\.summon-picker-item > span\.item-name\b/ },
  // divinità e pantheon: esente SOLO il nome proprio, senza parole funzionali (and, of, the, e, di). Un nome che ne ha è
  // descrittivo («Keepers of the Hearth», «Upion and Warrik») e va tradotto: resta in elenco, con gravità bassa
  { selettore: /span\.deity-name\b/, testo: /^(?!.*\b(?:and|of|the|e|di)\b).*$/i },
  // Sfoglia: sotto il nome italiano la riga scrive apposta il nome originale inglese (ContentBrowser.tsx, titolo
  // «Nome originale»; compare solo quando il nome italiano c'è ed è diverso)
  { selettore: /div\.content-browser-row-name > span\.text-sm\.text-muted/ },
  // il Bigino del GM scrive apposta «Italiano (English)» per ritrovare la capacità nello statblock (stesso pattern dell'eccezione
  // «bigino-nome-tra-parentesi» dell'audit del testo italiano, #340)
  { selettore: /\bgm-cheat/, testo: /^[^()]+ \([A-Z][A-Za-z' -]+\)$/ },
  // «For» da solo: l'abbreviazione italiana di Forza (colonna delle caratteristiche in stampa), non la preposizione inglese
  { testo: /^For$/ },
];
// Una voce vale quando corrispondono TUTTE le condizioni che dichiara (selettore, testo)
const daIgnorare = (v) => NON_LINGUA.some((x) => (!x.testo || x.testo.test(v.t)) && (!x.selettore || x.selettore.test(v.s)));

// ---- Argomenti ----
const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k);
const arg = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const uso = (msg) => {
  console.error((msg ? msg + '\n\n' : '') + 'Uso: npm run qa:lingua-layout [-- --solo a,b] [--vp 1440,768,375] [--aggiorna|--abbassa] [--out cartella] [--senza-build|--riusa-build] [--paralleli 1|2|3] [--elenco]');
  process.exit(2);
};
const NOTE_FLAG = ['--solo', '--vp', '--aggiorna', '--abbassa', '--out', '--senza-build', '--riusa-build', '--paralleli', '--elenco'];
const ignoti = argv.filter((a) => a.startsWith('--') && !NOTE_FLAG.includes(a));
if (ignoti.length) uso('Opzioni sconosciute: ' + ignoti.join(', '));
if (flag('aggiorna') && flag('abbassa')) uso('--aggiorna e --abbassa si escludono');
if (flag('senza-build') && flag('riusa-build')) uso('--senza-build e --riusa-build si escludono');
const paralleli = leggiParalleli(flag('paralleli') ? arg('paralleli') ?? '' : undefined, VP_GIRO.length, VP_GIRO.length);
if (paralleli === null) uso('--paralleli: da 1 a 3');
if (flag('elenco')) {
  for (const s of CATALOGO) console.log(`${s.nome.padEnd(36)} ${s.vps.map((v) => VIEWPORTS[v].w).join('/').padEnd(14)} ${(s.copre || []).join(', ')}`);
  console.log(`${'avvisi'.padEnd(36)} 1440/768/375   gli avvisi fissi in basso non coprono comandi (IT ed EN)`);
  console.log(`\n${CATALOGO.length} schermate più il passo «avvisi». Componenti non montati da nessuna parte (non apribili): ${NON_MONTATI.join(', ')}`);
  process.exit(0);
}
const solo = arg('solo')?.split(',').map((s) => s.trim()).filter(Boolean);
if (solo) { const x = solo.filter((n) => n !== 'avvisi' && !CATALOGO.some((s) => s.nome === n)); if (x.length) uso('Schermate sconosciute: ' + x.join(', ') + ' (--elenco per i nomi)'); }
const conAvvisi = !solo || solo.includes('avvisi');
let vps;
try { vps = risolviViewport(arg('vp'), VP_GIRO); } catch (e) { uso(e.message); }
if (vps.some((v) => !VP_GIRO.includes(v))) uso('Solo 1440, 768 e 375 (per le altre larghezze c\'è scripts/qa/layout.mjs)');
const completo = !solo && vps.length === VP_GIRO.length;
const schermate = CATALOGO.filter((s) => (!solo || solo.includes(s.nome)) && s.vps.some((v) => vps.includes(v)));
// Una schermata chiesta per nome che a queste larghezze non esiste non deve sembrare controllata
if (solo) { const x = solo.filter((n) => n !== 'avvisi' && !schermate.some((s) => s.nome === n)); if (x.length) uso(`Schermate che non esistono a ${vps.map((v) => VIEWPORTS[v].w).join(', ')}: ${x.join(', ')}`); }
const vpsSchermate = vps.filter((v) => schermate.some((s) => s.vps.includes(v)));

const OUT = path.resolve(arg('out') || path.join(TMP, 'report'));
richiediPlaywright(); // prima della build, per fallire subito

const leggiJson = (f, def) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return def; throw e; } };
const noti = leggiJson(NOTI, { voci: {} });
const bestiario = JSON.parse(fs.readFileSync(path.join(HERE, 'gm', 'bestiario.json'), 'utf8'));
// Le schermate senza una scheda propria (elenco personaggi, ingresso in sessione) vedono sempre questi tre personaggi
const CAMPIONE = ['A-guerriero-rune-incorporate-L5.json', 'G-bardo-composizioni-L5.json', 'Cbis-goblin-dokkaebi-mago-innato.json']
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', f), 'utf8')));
const wl = caricaWhitelist();
// `--out` è una cartella scelta da chi lancia: si tolgono SOLO i file che il comando scrive, mai la cartella
for (const f of ['riassunto.md', 'attuali.json']) fs.rmSync(path.join(OUT, f), { force: true });
for (const sotto of ['non-aperte', 'nuove']) {
  const dir = path.join(OUT, sotto);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (/@\d+\.png$/.test(f)) fs.rmSync(path.join(dir, f), { force: true });
}
const t0 = Date.now();
const secondi = (da) => Math.round((Date.now() - da) / 1000);

// ---- Uscita, build e server (ambiente-qa.mjs) ----
preparaUscita();
const { server, secondiBuild: tBuild } = await avviaQa({ senzaBuild: flag('senza-build'), riusaBuild: flag('riusa-build') });
console.log(`Anteprima su http://localhost:${server.port} - ${schermate.length} schermate, viewport ${vps.map((v) => VIEWPORTS[v].w).join(' e ')}${paralleli > 1 && vps.length > 1 ? ' in parallelo (le righe di una larghezza escono dopo quelle della precedente)' : ''}.`);

// ---- Analisi di uno stato della pagina ----
const taglia = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
/**
 * Aggiunge a `casi` (chiave -> { g, es, quanti }) quello che si vede ora. In una finestra a schede si chiama una volta per scheda
 * e `n` è la SOMMA: un caso fisso (intestazione, tasto di chiusura) conta una volta per ogni scheda, e un caso in più alza
 * sempre `n`, in qualunque scheda stia, anche se è identico a uno di un'altra scheda.
 */
async function analizzaStato(page, s, V, casi, vuota) {
  const scopeSel = s.scope || null;
  const layout = [];
  if (vuota) layout.push({ tipo: 'schermata-vuota', gravita: 'alta', sel: 'body', testo: '', dettaglio: 'app montata ma nessun testo visibile' });
  else {
    // I 44 px di tocco sono la regola del telefono (sotto i 768): a 768 c'è il layout desktop
    layout.push(...await controllaLayout(page, { scopeSel, touch: V.mobile, lista: s.lista, scelta: s.scelta, carta: s.carta }));
  }
  for (const f of layout) segna(casi, `${f.tipo}|${f.sel}`, f.gravita, [f.testo && `«${f.testo}»`, f.dettaglio].filter(Boolean).join(' '));
  // Anche per la lingua `n` conta i casi: la stessa stringa in un punto in più (altra riga, altra carta) alza il conteggio
  for (const v of await raccogli(page, scopeSel)) {
    if (daIgnorare(v)) continue;
    const bassa = LINGUA_BASSA.some((re) => re.test(v.s));
    for (const r of analizza(v.t, wl)) segna(casi, `lingua-${r.regola}|${taglia(v.t, 160)}`, bassa ? 'bassa' : GRAVITA_LINGUA[r.regola] || 'media', `${r.dettaglio} in ${v.k} @ ${v.s}`);
  }
}

/** Conta un caso nella riga `k` dell'elenco ({ n, g, es }): gravità la peggiore, esempi i primi tre diversi (righe o pulsanti colpevoli). */
function segna(casi, k, g, es) {
  const e = casi.get(k) || { n: 0, g, es: '' };
  const uno = taglia(es, 200), gia = e.es ? e.es.split(' ;; ') : [];
  if (gia.length < 3 && !gia.includes(uno)) e.es = [...gia, uno].join(' ;; ');
  e.n++; if (ORDINE[g] < ORDINE[e.g]) e.g = g;
  casi.set(k, e);
}

// ---- Giro ----
const trovate = new Map(); // schermata@w -> Map(chiave -> voce)
const istantanee = new WeakMap();
const bloccate = new Set();
const senzaFont = new Set();
const erroriPagina = new WeakMap(); // pagina -> eccezioni della schermata in corso (le due larghezze girano insieme)
const memoriaScena = (scena, id) => {
  const mostri = { 'pf2e-gm-monsters': JSON.stringify(bestiario) };
  if (scena === 'gm') return { ...mostri, ...memoriaSessione(scenaGM(bestiario)) };
  if (scena === 'gm-senza-sessione') return { ...mostri, ...memoriaSessione({ ...scenaGM(bestiario), attiva: null, sessione: null }) };
  if (scena === 'giocatore') return { ...mostri, ...memoriaSessione(scenaGiocatore(bestiario, id)) };
  return { 'pf2e-auth-hint': '0' };
};

let esiti;
let provati = false; // le prove sintetiche girano una volta sola, sulla prima pagina aperta
try {
  // con `--solo avvisi` non c'è nessuna schermata da aprire
  esiti = !schermate.length ? { ok: [], na: [], errori: [], motivi: {} } : await eseguiGiro({
    work: path.join(TMP, '_work'), vps: vpsSchermate, schermate, paralleli,
    log: (r) => console.log(r),
    opzioni: OPZIONI_BROWSER,
    async suPagina(page) {
      stato.contesti.add(page.context());
      if (!provati) {
        provati = true;
        const guasti = await provaControlli(page);
        if (guasti.length) throw new Error(`controlli di layout guasti (lingua-layout-prove.mjs):\n  ${guasti.join('\n  ')}`);
        console.log(`Prove dei controlli di layout: ${PROVE.length} su ${PROVE.length}.`);
      }
      await page.clock.setFixedTime(new Date(QUANDO + 5000)); // orario fermo (i timer scorrono): due giri vedono la stessa pagina
      page.setDefaultTimeout(30000);
      erroriPagina.set(page, []);
      page.on('pageerror', (e) => erroriPagina.get(page).push(String(e.message || e).split('\n')[0]));
      page.on('requestfailed', (r) => { try { const u = new URL(r.url()); if (u.hostname !== 'localhost') bloccate.add(u.hostname); } catch { /* url non valido */ } });
    },
    // Ogni schermata riparte dalla stessa memoria: l'ordine del giro (e `--solo`) non cambia il risultato
    async prima({ page, s, BASE, id }) {
      await fermaSeInterrotto();
      // pagina neutra della stessa origine: l'app precedente salva qui, prima del ripristino. Un secondo tentativo, perché la
      // pagina di prima può ancora muovere la cronologia (finestra chiusa con Esc dopo un'apertura fallita) e interrompere il primo
      await page.goto(`${BASE}/vite.svg`).catch(async () => { await page.waitForTimeout(700); await page.goto(`${BASE}/vite.svg`); });
      if (!istantanee.has(page)) istantanee.set(page, await page.evaluate(() => ({ ...localStorage })));
      const base = istantanee.get(page);
      // In memoria solo il personaggio della schermata (o il campione fisso): il numero di schede seminate dipende da quali
      // schermate si lanciano, e l'elenco personaggi conterebbe cose diverse con `--solo`
      const seminati = JSON.parse(base['pf2e-characters'] || '[]');
      const personaggi = id ? seminati.filter((c) => c.id === id) : CAMPIONE;
      const memoria = { ...base, 'pf2e-characters': JSON.stringify(personaggi), ...memoriaScena(s.scena, id) };
      await page.evaluate((m) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); }, memoria);
      erroriPagina.set(page, []);
    },
    async suNonAperta({ page, nome }) { await page.screenshot({ path: path.join(OUT, 'non-aperte', `${nome}.png`) }); },
    async perSchermata({ page, nome, s, V, ms, vuota }) {
      const casi = new Map();
      await analizzaStato(page, s, V, casi, vuota);
      let nSchede = 0;
      if (s.schede && !vuota) {
        // Schede sparite o non cliccabili = errore del giro: altrimenti le loro righe risulterebbero «risolte» con uscita 0
        const totale = await page.locator(SCHEDE_MODALE).count();
        if (totale < 2) throw new Error(`schede della finestra non trovate (${totale}): il selettore delle schede non corrisponde più`);
        for (let i = 0; i < totale; i++) {
          const scheda = page.locator(SCHEDE_MODALE).nth(i);
          if (await scheda.isDisabled({ timeout: 8000 })) continue; // spenta dall'app (privilegio non ancora ottenuto): non si apre
          await scheda.click({ timeout: 8000 });
          await page.waitForTimeout(350);
          await page.mouse.move(0, 0);
          await analizzaStato(page, s, V, casi, false);
          nSchede++;
        }
      }
      for (const m of erroriPagina.get(page)) segna(casi, `errore-pagina|${taglia(m, 120)}`, 'alta', m);
      const voci = casi;
      if (!await page.evaluate(() => [...document.fonts].some((f) => /Inter/.test(f.family) && f.status === 'loaded'))) senzaFont.add(nome);
      trovate.set(nome, voci);
      const nuove = [...voci].filter(([k, v]) => { const b = noti.voci[`${nome}|${k}`]; return !b || v.n > b.n; });
      if (nuove.length) await page.screenshot({ path: path.join(OUT, 'nuove', `${nome}.png`) });
      return `${nome.padEnd(40)} ok ${ms()}s${nSchede ? ` (${nSchede} schede)` : ''} | ${voci.size} voci${flag('aggiorna') ? '' : `, ${nuove.length} nuove`}`;
    },
  });
  if (conAvvisi) {
    await fermaSeInterrotto();
    fs.mkdirSync(path.join(TMP, '_work'), { recursive: true });
    process.chdir(path.join(TMP, '_work')); // lib.mjs mette i profili nella cartella corrente: va importata dopo
    const { provaAvvisi } = await import('./avvisi.mjs');
    const a = await provaAvvisi({
      larghezze: vps.map((v) => VIEWPORTS[v].w), paralleli: Math.min(paralleli, 2), opzioni: OPZIONI_BROWSER,
      alContesto: (ctx) => stato.contesti.add(ctx), cartellaScatti: path.join(OUT, 'nuove'),
    });
    for (const [nome, voci] of a.trovate) trovate.set(nome, voci);
    esiti.na.push(...a.nonAperte);
    esiti.errori.push(...a.errori);
    Object.assign(esiti.motivi, a.motivi);
    console.log(`avvisi: ${a.casi} casi provati`);
  }
} finally {
  await server.chiudi();
}
// Un segnale durante l'ultima schermata (o subito dopo) non deve arrivare al confronto: né uscita 0/1, né elenco riscritto
await fermaSeInterrotto();

// ---- Confronto con l'elenco noto ----
const attuali = {};
// In parallelo `trovate` si riempie in ordine d'arrivo: si rimette nell'ordine di una larghezza dopo l'altra (l'ordinamento è
// stabile), così riassunto ed elenco non cambiano da un giro all'altro
const posizione = (nome) => vps.findIndex((v) => nome.endsWith(`@${VIEWPORTS[v].w}`));
const inOrdine = [...trovate].sort((a, b) => posizione(a[0]) - posizione(b[0]));
for (const [nome, voci] of inOrdine) for (const [k, v] of voci) attuali[`${nome}|${k}`] = v;
const eseguite = new Set(inOrdine.map(([nome]) => nome));
const schermataDi = (k) => k.slice(0, k.indexOf('|'));
const nuove = [], aumentate = [], risolte = [], ridotte = [];
for (const [k, v] of Object.entries(attuali)) {
  const b = noti.voci[k];
  if (!b) nuove.push([k, v]); else if (v.n > b.n) aumentate.push([k, v, b]); else if (v.n < b.n) ridotte.push([k, v, b]);
}
for (const [k, b] of Object.entries(noti.voci)) if (eseguite.has(schermataDi(k)) && !attuali[k]) risolte.push([k, b]);
const nomiAttesi = new Set([
  ...CATALOGO.flatMap((s) => s.vps.map((v) => `${s.nome}@${VIEWPORTS[v].w}`)),
  ...blocchiAvvisi(VP_GIRO.map((v) => VIEWPORTS[v].w)).map((b) => b.nome),
]);
const orfane = Object.keys(noti.voci).filter((k) => !nomiAttesi.has(schermataDi(k)));

// Scheda vuota e avviso di errore non sono difetti da mettere in elenco: sono schermate non viste, e fanno uscire con 1 sempre
const MAI_NOTE = /\|(schermata-vuota|errore-schermata)\|/;
const rotte = Object.keys(attuali).filter((k) => MAI_NOTE.test(k));

function scriviNoti(voci) {
  for (const k of Object.keys(voci)) if (MAI_NOTE.test(k)) delete voci[k];
  const corpo = Object.keys(voci).sort().map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(voci[k])}`).join(',\n');
  fs.mkdirSync(path.dirname(NOTI), { recursive: true });
  fs.writeFileSync(NOTI, `{\n  "_info": ${JSON.stringify(INFO)},\n  "voci": {\n${corpo}\n  }\n}\n`);
}
const conNota = (k, v) => (noti.voci[k]?.nota ? { ...v, nota: noti.voci[k].nota } : v);
if (flag('aggiorna')) {
  const voci = Object.fromEntries(Object.entries(noti.voci).filter(([k]) => !eseguite.has(schermataDi(k)) && !(completo && !nomiAttesi.has(schermataDi(k)))));
  for (const [k, v] of Object.entries(attuali)) voci[k] = conNota(k, v);
  scriviNoti(voci);
  console.log(`\nElenco noto aggiornato: ${Object.keys(voci).length} voci in ${path.relative(REPO, NOTI)}`);
} else if (flag('abbassa')) {
  const voci = {};
  for (const [k, b] of Object.entries(noti.voci)) {
    if (completo && !nomiAttesi.has(schermataDi(k))) continue;
    if (!eseguite.has(schermataDi(k))) voci[k] = b;
    else if (attuali[k]) voci[k] = { ...b, n: Math.min(b.n, attuali[k].n) };
  }
  scriviNoti(voci);
  console.log(`\nElenco noto abbassato: ${Object.keys(voci).length} voci (erano ${Object.keys(noti.voci).length})`);
}

// ---- Riassunto ----
const regressioni = flag('aggiorna') ? 0 : nuove.length + aumentate.length;
const nonAperte = esiti.na;
const rosso = regressioni > 0 || nonAperte.length > 0 || esiti.errori.length > 0 || rotte.length > 0;
const ordina = (lista) => lista.sort((a, b) => ORDINE[a[1].g] - ORDINE[b[1].g] || a[0].localeCompare(b[0]));
const perTipo = {};
for (const [k, v] of Object.entries(attuali)) {
  const tipo = k.split('|')[1];
  const t = (perTipo[tipo] ||= { alta: 0, media: 0, bassa: 0, totale: 0 });
  t[v.g]++; t.totale++;
}
const tabella = ['| tipo | alta | media | bassa | totale |', '|---|---|---|---|---|', ...Object.entries(perTipo).sort().map(([t, v]) => `| ${t} | ${v.alta} | ${v.media} | ${v.bassa} | ${v.totale} |`)];
const sezione = (titolo, righe, max) => (righe.length ? ['', `## ${titolo} (${righe.length})`, '', ...righe.slice(0, max).map((r) => '- ' + r), ...(righe.length > max ? [`- … e altre ${righe.length - max}`] : [])] : []);
const rigaVoce = ([k, v, b]) => `[${v.g}] ${k}${b ? ` n=${b.n}->${v.n}` : v.n > 1 ? ` n=${v.n}` : ''}${v.es ? ` - ${v.es}` : ''}`;
const testa = [
  '# QA di lingua e layout', '',
  `**Esito: ${rosso ? 'ROSSO (uscita 1)' : 'VERDE (uscita 0)'}** - ${eseguite.size} schermate@larghezza analizzate, ${nonAperte.length} non aperte, ${esiti.errori.length} errori del giro.`,
  `Durata ${secondi(t0)} s (build ${tBuild} s). Voci presenti ora: ${Object.keys(attuali).length}; nuove ${flag('aggiorna') ? 0 : nuove.length}, aumentate ${flag('aggiorna') ? 0 : aumentate.length}, risolte ${risolte.length}, ridotte ${ridotte.length}.`,
  `Richieste esterne bloccate: ${bloccate.size ? [...bloccate].sort().join(', ') : 'nessuna'}.`,
  ...(senzaFont.size ? ['', `ATTENZIONE: il font Inter non si è caricato in ${senzaFont.size} schermate (senza rete?): le misure possono differire.`] : []),
  '', ...tabella,
];
const corpo = (max) => [
  ...sezione('Schermate non aperte', nonAperte.map((n) => `${n}: ${esiti.motivi[n]}`), max),
  ...sezione('Errori del giro', esiti.errori.map((n) => `${n}: ${esiti.motivi[n] || ''}`), max),
  ...sezione('Schermate vuote o con l\'avviso di errore (non si possono mettere in elenco)', rotte, max),
  ...(flag('aggiorna') ? [] : [...sezione('Voci nuove', ordina(nuove).map(rigaVoce), max), ...sezione('Voci aumentate', ordina(aumentate).map(rigaVoce), max)]),
  ...sezione('Risolte (si tolgono con --abbassa)', risolte.map(([k]) => k), max),
  ...sezione('Ridotte (si abbassano con --abbassa)', ridotte.map(([k, v, b]) => `${k} n=${b.n}->${v.n}`), max),
  ...(completo ? sezione('Voci di schermate che non esistono più (le toglie --abbassa)', orfane, max) : []),
];
fs.writeFileSync(path.join(OUT, 'riassunto.md'), [...testa, ...corpo(Infinity)].join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'attuali.json'), JSON.stringify(Object.fromEntries(Object.keys(attuali).sort().map((k) => [k, attuali[k]])), null, 1));
console.log('\n' + [...testa, ...corpo(40)].join('\n'));
console.log(`\nRiassunto completo: ${path.join(OUT, 'riassunto.md')} (schermate delle voci nuove in nuove/, di quelle non aperte in non-aperte/)`);
process.exit(rosso ? 1 : 0);
