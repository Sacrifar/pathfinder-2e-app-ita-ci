// Motore dei flussi di `npm run qa:flussi` (K14). Un flusso è una funzione `esegui(t)` fatta di passi; ogni passo ha le sue
// ATTESE scritte. Due tipi di esito, da non confondere:
//   - attesa non rispettata = un rilievo (`flusso@larghezza|passo|attesa`, con `n` = casi che la violano): il flusso va avanti,
//     il rilievo si confronta con l'elenco noto;
//   - passo che non si può fare (comando che non c'è, attesa di Playwright scaduta, eccezione della pagina) = flusso
//     INTERROTTO: fa sempre uscire con 1 e non si può mettere in elenco.
// Le attese vengono dai report dei QA (docs/report/qa-e1*.md, fix-qa-e1*.md) e dalle decisioni documentate, non da quello che
// l'app fa oggi. Lo stato si legge dal personaggio salvato (localStorage), per `instanceId`, come ha fatto il QA; il DOM serve
// per titoli, avvisi, focus e stampa.
import fs from 'node:fs';
import path from 'node:path';

export const T = { timeout: 10000 };
const CHIAVE = 'pf2e-characters';

export function creaContesto({ page, lib, repo, flusso, V, vp }) {
  const nome = `${flusso.nome}@${V.w}`;
  const rilievi = new Map(); // chiave -> { n, es }
  const passi = [];
  let attese = 0;
  let corrente = '';
  const erroriPagina = [];
  const dialoghi = []; // { testo, atteso }
  const attesiDialoghi = [];
  page.on('pageerror', (e) => erroriPagina.push(String(e.message || e).split('\n')[0]));
  // lib.launch accetta ogni finestra di dialogo: qui si annotano, e una non annunciata dal flusso è un rilievo
  page.on('dialog', (d) => {
    const i = attesiDialoghi.findIndex((re) => re.test(d.message()));
    if (i >= 0) attesiDialoghi.splice(i, 1);
    dialoghi.push({ testo: d.message().slice(0, 160), atteso: i >= 0 });
  });

  const t = {
    page, V, vp, mobile: V.mobile, BASE: lib.BASE, nome,
    get rilievi() { return rilievi; },
    get passi() { return passi; },
    get attese() { return attese; },
    get passoCorrente() { return corrente; },

    /** Attesa con l'elenco di ciò che la viola (vuoto = rispettata). */
    attesa(testo, violazioni) {
      attese++;
      if (violazioni.length) rilievi.set(`${nome}|${corrente}|${testo}`, { n: violazioni.length, es: violazioni.map(String).join('; ').slice(0, 220) });
    },
    /** Attesa sì/no; `dettaglio` dice che cosa si è visto invece. */
    vero(testo, condizione, dettaglio = 'non rispettata') { t.attesa(testo, condizione ? [] : [typeof dettaglio === 'function' ? dettaglio() : dettaglio]); },
    uguale(testo, ottenuto, atteso) { const a = JSON.stringify(ottenuto), b = JSON.stringify(atteso); t.vero(testo, a === b, `ottenuto ${a}, atteso ${b}`); },
    /** La prossima finestra di dialogo che corrisponde è prevista. */
    dialogoPrevisto(re) { attesiDialoghi.push(re); },

    async passo(etichetta, fn) {
      corrente = etichetta;
      passi.push(etichetta);
      const daDialoghi = dialoghi.length;
      await fn();
      if (erroriPagina.length) throw new Error('eccezione della pagina: ' + erroriPagina.splice(0).join(' | ').slice(0, 300));
      if (await page.locator('[data-testid="chunk-fallback"], #root > div[role="alert"]').count()) throw new Error('avviso di errore a tutto schermo');
      const inattesi = dialoghi.slice(daDialoghi).filter((d) => !d.atteso).map((d) => d.testo);
      if (inattesi.length) rilievi.set(`${nome}|${corrente}|nessuna finestra di dialogo non prevista`, { n: inattesi.length, es: inattesi.join('; ').slice(0, 220) });
    },

    /** Prima scheda di una fixture QA (copia: la si può cambiare, i file non si toccano). */
    fixture(file) { const j = JSON.parse(fs.readFileSync(path.join(repo, 'scripts', 'qa', 'fixtures', file), 'utf8')); return structuredClone(Array.isArray(j) ? j[0] : j); },
    /** Memoria pulita con SOLO questi personaggi (più le chiavi in `altro`). */
    async memoria(personaggi, altro = {}) {
      await page.goto(`${lib.BASE}/vite.svg`);
      await page.evaluate((m) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(m)) localStorage.setItem(k, v); },
        // I flussi mobili usano gli id delle linguette classiche in tab().
        { 'pf2e-language': 'it', 'pf2e-auth-hint': '0', [CHIAVE]: JSON.stringify(personaggi),
          ...(V.mobile ? { 'pf2e-mobile-ui': 'attuale' } : {}), ...altro });
    },
    async scheda(id) { await lib.sheet(page, id); },
    /** Memoria pulita con quel personaggio e la sua scheda aperta. */
    async apri(personaggio, altro) { await t.memoria([personaggio], altro); await t.scheda(personaggio.id); },
    /** Tutti i personaggi salvati, dopo che il salvataggio si è assestato (due letture uguali). */
    async salvati() {
      let prima = null;
      for (let i = 0; i < 14; i++) {
        await page.waitForTimeout(450);
        const ora = await page.evaluate((k) => localStorage.getItem(k) || '[]', CHIAVE);
        if (ora === prima) return JSON.parse(ora);
        prima = ora;
      }
      throw new Error('il salvataggio del personaggio non si assesta');
    },
    async pg(id) { const tutti = await t.salvati(); const c = id ? tutti.find((x) => x.id === id) : tutti[0]; if (!c) throw new Error('personaggio non trovato nella memoria'); return c; },

    // ---- navigazione ----
    async clic(selettore, testo) {
      let l = page.locator(selettore);
      if (testo) l = l.filter({ hasText: testo });
      await l.filter({ visible: true }).first().click(T);
      await page.waitForTimeout(450);
    },
    /** Scheda interna: nome della linguetta desktop e chiave di quella mobile. */
    async tab(desktop, mobile) {
      if (V.mobile) await page.locator(`[role=tab][id$="-${mobile}"]`).click(T);
      else await page.locator('button.character-tab').filter({ hasText: new RegExp(`^\\s*${desktop}\\s*$`, 'i') }).click(T);
      await page.waitForTimeout(550);
    },
    testo: (selettore = 'body') => page.evaluate((s) => ([...document.querySelectorAll(s)].slice(-1)[0]?.innerText || '').replace(/\s+/g, ' '), selettore),
    aspetta: (ms) => page.waitForTimeout(ms),
  };
  return t;
}

/** Differenze fra due elenchi di voci dell'inventario, per `instanceId`. */
export function diffVoci(prima, dopo) {
  const a = new Map(prima.map((e) => [e.instanceId, e])), b = new Map(dopo.map((e) => [e.instanceId, e]));
  return {
    nuove: dopo.filter((e) => !a.has(e.instanceId)),
    sparite: prima.filter((e) => !b.has(e.instanceId)),
    cambiate: prima.filter((e) => b.has(e.instanceId) && JSON.stringify(e) !== JSON.stringify(b.get(e.instanceId))).map((e) => ({ prima: e, dopo: b.get(e.instanceId) })),
  };
}

/** Monete in pezzi di rame. */
export const rame = (m = {}) => (m.pp || 0) * 1000 + (m.gp || 0) * 100 + (m.sp || 0) * 10 + (m.cp || 0);
