// Confronto automatico dell'HTML dei pannelli tra due basi (due URL o due porte): «il markup è invariato» / «queste righe sono cambiate».
// Vedi docs/QA-PLAYBOOK.md, sezione «Confronto HTML tra due basi». Sta sopra scripts/qa/lib.mjs (launch, ready, seed, REPO).
//
//   node scripts/qa/confronta-html.mjs --a http://localhost:5181 --b http://localhost:5182 --fixture Q01-guerriero-arsenale-L12 \
//        --sel ".character-tabs,.defense-panel" [--width 1440|375] [--lang it|en] [--tab Attacchi] [--out confronto.md|confronto.diff]
//
// Opzioni:
//   --a <url> --b <url>      le due basi (default: --a http://localhost:$QA_PORT, --b obbligatoria)
//   --fixture <nome|file>    fixture di scripts/qa/fixtures/ da seminare in entrambe le basi (apre /sheet/<id>); senza, si apre --path
//   --path <percorso>        pagina da aprire (default /sheet/<id> con --fixture, altrimenti /characters)
//   --tab <nome>             clic sul tab della scheda prima della cattura (testo del tab, es. Attacchi)
//   --sel <a,b,c>            selettori CSS (separati da virgola) da catturare; --sel-file <json> = array di stringhe o di {nome, selettore, tab?}
//   --width <px>             larghezza della finestra (default 1440; 375 = mobile con touch)
//   --lang <it|en>           lingua forzata (default it)
//   --tieni-stile            non scartare l'attributo style (default: scartato, è instabile)
//   --ignora-attr <a,b>      altri attributi da scartare (oltre a id generati, style, data-radix-*, aria-controls/labelledby/describedby generati)
//   --out <file>             scrive il rapporto in un file (.md = Markdown, altro = diff semplice); senza, stampa a video
//   --max-righe <n>          righe di differenza mostrate per selettore (default 80)
// Variabili: QA_PLAYWRIGHT_DIR, QA_CHROMIUM_EXE (come gli altri script del kit). Uscita: 0 = tutto uguale, 1 = almeno una differenza, 2 = uso o cattura sbagliati.
// Le basi NON vanno fermate né riavviate: lo script apre solo una finestra propria, con un profilo proprio, nella cartella corrente (lancia da una cartella nello scratchpad).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Attributi sempre scartati: gli id generati cambiano a ogni caricamento. Funzione pura, provata da src/utils/qaConfrontaHtml.test.ts */
export const GENERATED_ID = /^(:r[0-9a-z]+:|radix-.*|react-aria.*|headlessui-.*|«.*»|[a-z]*-?\d{6,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * HTML ripulito e normalizzato di un elemento, UNA riga per tag/testo, indentata: così il confronto per righe dice cosa è cambiato.
 * Funzione `pulisciInPagina` serializzata nella pagina (niente chiusure): riceve [selettore, opzioni].
 */
export function pulisciInPagina([selettore, { tieniStile, ignora, generatedSrc }]) {
  const el = document.querySelector(selettore);
  if (!el) return null;
  const generated = new RegExp(generatedSrc.source, generatedSrc.flags);
  const refAttrs = ['aria-controls', 'aria-labelledby', 'aria-describedby', 'for', 'id', 'aria-owns'];
  const lines = [];
  const walk = (n, depth) => {
    const pad = '  '.repeat(depth);
    if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t) lines.push(`${pad}"${t}"`); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName.toLowerCase();
    if (['script', 'style', 'noscript', 'canvas'].includes(tag)) return;
    const attrs = [];
    for (const a of [...n.attributes].sort((x, y) => x.name.localeCompare(y.name))) {
      if (a.name === 'style' && !tieniStile) continue;
      if (a.name.startsWith('data-radix') || ignora.includes(a.name)) continue;
      if (refAttrs.includes(a.name)) { if (generated.test(a.value) || a.value.split(/\s+/).every(v => generated.test(v))) continue; }
      if (a.name === 'class') { const c = a.value.split(/\s+/).filter(Boolean).sort().join(' '); if (c) attrs.push(`class="${c}"`); continue; }
      attrs.push(a.value === '' ? a.name : `${a.name}="${a.value.replace(/\s+/g, ' ').trim()}"`);
    }
    // Stato dei campi (React lo tiene nelle PROPRIETA', non negli attributi): checked, value, selected, disabled
    if (['input', 'select', 'textarea', 'option'].includes(tag)) {
        const prop = [];
        if (tag === 'input' && ['checkbox', 'radio'].includes(n.type)) prop.push(`checked=${n.checked}`);
        if (tag !== 'option' && !(tag === 'input' && ['checkbox', 'radio'].includes(n.type))) prop.push(`value=${JSON.stringify(String(n.value))}`);
        if (tag === 'option') prop.push(`selected=${n.selected}`);
        prop.push(`disabled=${n.disabled}`);
        attrs.push(...prop.map(p => `{${p}}`));
    }
    lines.push(`${pad}<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`);
    for (const c of n.childNodes) walk(c, depth + 1);
  };
  walk(el, 0);
  return { html: lines.join('\n'), testo: (el.innerText || '').split('\n').map(s => s.trim()).filter(Boolean).join('\n') };
}

/** Differenze riga per riga (LCS): righe tolte `- ` e aggiunte `+ `, nell'ordine in cui compaiono. Funzione pura. */
export function diffRighe(a, b) {
  const A = String(a ?? '').split('\n'), B = String(b ?? '').split('\n');
  if (A.length * B.length > 4_000_000) { // pannelli enormi: confronto per insiemi (perde l'ordine, ma resta utile)
    const sa = new Set(A), sb = new Set(B);
    return [...A.filter(x => !sb.has(x)).map(x => `- ${x}`), ...B.filter(x => !sa.has(x)).map(x => `+ ${x}`)];
  }
  const n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(`- ${A[i++]}`); else out.push(`+ ${B[j++]}`);
  }
  while (i < n) out.push(`- ${A[i++]}`);
  while (j < m) out.push(`+ ${B[j++]}`);
  return out;
}

/** Rapporto del confronto: `risultati` = [{ nome, selettore, a, b }] con a/b = { html, testo } o null (selettore assente). Ritorna { testo, differenze } */
export function rapporto(risultati, { formato = 'diff', maxRighe = 80, intestazione = '' } = {}) {
  const md = formato === 'md';
  const out = [];
  if (intestazione) out.push(md ? `# ${intestazione}\n` : `# ${intestazione}`);
  let differenze = 0;
  for (const r of risultati) {
    const titolo = r.nome || r.selettore;
    if (!r.a || !r.b) {
      if (!r.a && !r.b) { out.push(md ? `## ${titolo}\n\nselettore assente in entrambe le basi (\`${r.selettore}\`)\n` : `== ${titolo}: selettore assente in entrambe le basi`); continue; }
      differenze++;
      out.push(md ? `## ${titolo}\n\n**DIVERSO**: selettore presente solo nella base ${r.a ? 'A' : 'B'} (\`${r.selettore}\`)\n` : `== ${titolo}: DIVERSO, presente solo nella base ${r.a ? 'A' : 'B'}`);
      continue;
    }
    const html = diffRighe(r.a.html, r.b.html), testo = diffRighe(r.a.testo, r.b.testo);
    if (html.length === 0 && testo.length === 0) { out.push(md ? `## ${titolo}\n\nmarkup e testo uguali (${r.a.html.split('\n').length} righe)\n` : `== ${titolo}: markup e testo uguali (${r.a.html.split('\n').length} righe)`); continue; }
    differenze++;
    const cut = (l) => (l.length > maxRighe ? [...l.slice(0, maxRighe), `… altre ${l.length - maxRighe} righe`] : l);
    const blocco = (titoloBlocco, l) => (md ? `### ${titoloBlocco}\n\n\`\`\`diff\n${cut(l).join('\n')}\n\`\`\`\n` : `-- ${titoloBlocco}\n${cut(l).join('\n')}`);
    const nota = html.length === 0 ? 'markup uguale ma testo visibile diverso (visibilità, stile scartato)' : `${html.length} righe di markup (${html.filter(l => l[0] === '-').length} tolte, ${html.filter(l => l[0] === '+').length} aggiunte)`;
    out.push(md ? `## ${titolo}\n\n**DIVERSO**: ${nota}\n` : `== ${titolo}: DIVERSO, ${nota}`);
    out.push(blocco('testo leggibile', testo.length ? testo : ['(il testo è uguale: cambiano solo markup o classi)']));
    if (html.length) out.push(blocco('markup', html));
  }
  out.push(md ? `\n**Esito**: ${differenze === 0 ? 'tutto uguale' : `${differenze} selettori diversi`}\n` : `ESITO: ${differenze === 0 ? 'tutto uguale' : `${differenze} selettori diversi`}`);
  return { testo: out.join('\n') + '\n', differenze };
}

/** Elenco dei selettori da `--sel` e/o `--sel-file` (array di stringhe o di { nome, selettore, tab? }) */
export function leggiSelettori({ sel, selFile }) {
  const out = [];
  if (sel) for (const s of sel.split(',').map(x => x.trim()).filter(Boolean)) out.push({ nome: s, selettore: s });
  if (selFile) {
    const j = JSON.parse(fs.readFileSync(selFile, 'utf8'));
    for (const x of Array.isArray(j) ? j : []) out.push(typeof x === 'string' ? { nome: x, selettore: x } : { nome: x.nome || x.selettore, selettore: x.selettore, ...(x.tab ? { tab: x.tab } : {}) });
  }
  return out.filter(x => x.selettore);
}

async function main() {
  const argv = process.argv.slice(2);
  const arg = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
  const usage = (msg) => { console.error(`${msg ? msg + '\n\n' : ''}Uso: node scripts/qa/confronta-html.mjs --a <url> --b <url> [--fixture <nome>] [--path </percorso>] [--tab <nome>] --sel <sel1,sel2> | --sel-file <json> [--width 1440|375] [--lang it|en] [--tieni-stile] [--ignora-attr a,b] [--out file.md|file.diff] [--max-righe 80]`); process.exit(2); };
  const a = arg('a') || `http://localhost:${process.env.QA_PORT || '5181'}`, b = arg('b');
  if (!b) usage('manca --b (la base da confrontare)');
  const selettori = leggiSelettori({ sel: arg('sel'), selFile: arg('sel-file') });
  if (selettori.length === 0) usage('nessun selettore (--sel o --sel-file)');
  const width = Number(arg('width') || 1440), mobile = width < 768;
  const lang = arg('lang') || 'it';
  const opzioni = { tieniStile: argv.includes('--tieni-stile'), ignora: (arg('ignora-attr') || '').split(',').map(s => s.trim()).filter(Boolean), generatedSrc: { source: GENERATED_ID.source, flags: GENERATED_ID.flags } };
  const { launch, ready, seed, done, REPO, DIR } = await import('./lib.mjs');
  // Profilo, console.log e --out finiscono nella cartella corrente: dentro il repo sporcherebbero il lavoro
  const rel = path.relative(REPO, DIR);
  if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) usage(`la cartella corrente (${DIR}) è dentro il repo: lancia da una cartella nello scratchpad, \`cd <scratchpad> && node <repo>/scripts/qa/confronta-html.mjs …\``);
  let file;
  let id;
  if (arg('fixture')) {
    const nome = arg('fixture');
    file = path.isAbsolute(nome) ? nome : path.join(REPO, 'scripts', 'qa', 'fixtures', nome.endsWith('.json') ? nome : `${nome}.json`);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    id = (Array.isArray(parsed) ? parsed[0] : parsed).id;
  }
  const percorso = arg('path') || (id ? `/sheet/${id}` : '/characters');
  const { ctx, page, logs } = await launch({ mobile, profile: 'confronta-html', fresh: true, width, height: mobile ? 812 : 900, lang });
  const catturato = {};
  try {
    for (const [chiave, base] of [['a', a], ['b', b]]) {
      await ready(page, base);
      // Stessa interfaccia classica sulle due basi, anche se cambia il valore predefinito.
      if (mobile) await page.evaluate(() => localStorage.setItem('pf2e-mobile-ui', 'attuale'));
      if (file) await seed(page, file, { replace: false });
      await page.goto(base + percorso);
      await page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento|Loading/.test(t); }, null, { timeout: 150000 });
      await page.waitForTimeout(1500);
      catturato[chiave] = {};
      let tabCorrente = null;
      for (const s of selettori) {
        const tab = s.tab || arg('tab');
        if (tab && tab !== tabCorrente) { await page.locator('.character-tab', { hasText: tab }).first().click(); await page.waitForTimeout(900); tabCorrente = tab; }
        catturato[chiave][s.nome] = await page.evaluate(pulisciInPagina, [s.selettore, opzioni]);
      }
    }
  } finally { await done(ctx, logs, 'confronta-html'); }
  const formato = (arg('out') || '').endsWith('.md') ? 'md' : 'diff';
  const { testo, differenze } = rapporto(selettori.map(s => ({ ...s, a: catturato.a[s.nome], b: catturato.b[s.nome] })), {
    formato, maxRighe: Number(arg('max-righe') || 80),
    intestazione: `Confronto HTML: A ${a} / B ${b}, ${percorso}, ${width}px, ${lang}${arg('tab') ? `, tab ${arg('tab')}` : ''}`,
  });
  if (arg('out')) { const f = path.resolve(DIR, arg('out')); fs.writeFileSync(f, testo); console.log(`rapporto scritto in ${f}\n${differenze === 0 ? 'tutto uguale' : `${differenze} selettori diversi`}`); } else process.stdout.write(testo);
  process.exit(differenze === 0 ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e); process.exit(2); });
