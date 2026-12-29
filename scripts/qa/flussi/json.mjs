// Percorso 2: esporta il JSON dalla scheda, reimportalo (dal menu della scheda e da «Importa da file» nell'elenco) e controlla che
// la scheda sia identica: stessi dati salvati (a parte id e date) e stessi numeri a schermo. Attese: builder-mode (AGENTS.md:
// niente si perde), docs/report/qa-e1.md («Scheda vecchia importata»), B680 (da «Importa da file» una sola copia salvata e un
// messaggio coerente) e B704 (un avviso dice che l'importazione è riuscita).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { T } from './motore.mjs';

const VOLATILI = new Set(['id', 'createdAt', 'updatedAt', 'lastModified', 'lastSyncedAt']);
const vuoto = (x) => x === undefined || (x && typeof x === 'object' && Object.keys(x).length === 0);
/**
 * Differenze fra due schede, campo per campo (percorsi), senza i campi che cambiano per forza. Un campo assente e una raccolta
 * vuota sono la stessa scheda (l'importazione normalizza `undefined` in `[]`).
 */
function differenze(a, b, percorso = '', out = []) {
  if (vuoto(a) && vuoto(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!(percorso === '' && VOLATILI.has(k))) differenze(a[k], b[k], percorso ? `${percorso}.${k}` : k, out);
  } else if (a !== b) out.push(`${percorso}: ${JSON.stringify(a)?.slice(0, 40)} → ${JSON.stringify(b)?.slice(0, 40)}`);
  return out;
}

export default {
  nome: 'json',
  titolo: 'Esporta e reimporta il JSON: scheda identica, una sola copia, avviso',
  async esegui(t) {
    const { page } = t;
    const cartella = fs.mkdtempSync(path.join(os.tmpdir(), 'pf2e-flussi-json-'));
    try {
      const menu = async (voce) => {
        await page.getByRole('button', { name: /^Menu$/ }).first().click(T);
        await t.aspetta(500);
        if (voce) await t.clic('.main-menu-sidebar button', voce);
      };
      /** Numeri e testo di Armi, Difesa e Incantesimi, come li legge il giocatore. */
      const aSchermo = async () => {
        const out = {};
        for (const [desktop, mobile] of [['Armi', 'offense'], ['Difesa', 'defense'], ['Equipaggiamento', 'gear'], ['Talenti', 'feats']]) {
          await t.tab(desktop, mobile);
          await t.aspetta(300);
          out[desktop] = await t.testo(t.mobile ? '.mobile-sheet-content' : '.main-content-area');
        }
        return out;
      };
      const righeDiverse = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => { let i = 0; while (a[k][i] === b[k][i]) i++; return `${k}: «${a[k].slice(i, i + 60)}» → «${b[k].slice(i, i + 60)}»`; });

      for (const file of ['A-guerriero-rune-incorporate-L5.json', 'G-bardo-composizioni-L5.json']) {
        const breve = file[0] === 'A' ? 'guerriero' : 'bardo';
        const originale = { ...t.fixture(file), id: `k14-json-${breve}` };
        let scritto, salvata, schermo, percorsoFile;

        await t.passo(`${breve}: esporta il JSON dal menu`, async () => {
          await t.apri(originale);
          salvata = await t.pg();
          schermo = await aSchermo();
          const scarico = page.waitForEvent('download', T);
          await menu(/Esporta come JSON/);
          const d = await scarico;
          percorsoFile = path.join(cartella, `${breve}.json`);
          await d.saveAs(percorsoFile);
          const j = JSON.parse(fs.readFileSync(percorsoFile, 'utf8'));
          scritto = Array.isArray(j) ? j[0] : j.character || j;
          t.attesa('il file contiene la scheda salvata, senza perdite', differenze(salvata, scritto).filter((x) => !/^(customDefinitions|customPack|bundledCustom)/.test(x)));
        });

        await t.passo(`${breve}: «Importa da file» nell'elenco personaggi (B680)`, async () => {
          await t.memoria([]);
          await page.goto(`${t.BASE}/characters`);
          await page.locator('input[type=file]').first().waitFor({ state: 'attached', timeout: 30000 });
          await t.aspetta(800);
          await page.locator('input[type=file]').first().setInputFiles(percorsoFile);
          await t.aspetta(1500);
          const tutti = await t.salvati();
          t.uguale('è salvata una sola copia', tutti.length, 1);
          t.vero('la copia ha un id nuovo', tutti[0] && tutti[0].id !== originale.id, 'stesso id dell\'originale');
          t.attesa('i dati importati sono identici (a parte id e date)', tutti[0] ? differenze(scritto, tutti[0]) : ['nessuna copia']);
          const testo = await t.testo('body');
          t.vero('nessun messaggio di errore', !/non (è|e') stato|impossibile|errore|memoria piena/i.test(testo), testo.slice(0, 160));
          await t.scheda(tutti[0].id);
          t.attesa('a schermo la scheda è identica', righeDiverse(schermo, await aSchermo()));
        });

        await t.passo(`${breve}: «Importa da JSON» dal menu della scheda (B704)`, async () => {
          await t.apri({ ...t.fixture('QU-guerriero-L3.json'), id: 'k14-json-altro' });
          const altro = await t.pg();
          await menu();
          const scelta = page.waitForEvent('filechooser', T);
          await page.locator('.main-menu-sidebar button').filter({ hasText: /Importa da JSON/ }).first().click(T);
          await (await scelta).setFiles(percorsoFile);
          await page.waitForURL((u) => /\/sheet\//.test(u.pathname) && !u.pathname.endsWith('k14-json-altro'), { timeout: 30000 });
          const avviso = (await page.locator('.action-notice').allInnerTexts()).join(' ');
          await t.aspetta(1500);
          t.vero('un avviso dice che il personaggio è stato importato (B704)', /importat/i.test(avviso), `avvisi: «${avviso.slice(0, 80)}»`);
          const tutti = await t.salvati();
          const nuovo = tutti.find((c) => c.id !== 'k14-json-altro');
          t.uguale('ci sono due schede: quella di prima e quella importata', tutti.length, 2);
          t.attesa('la scheda che era aperta non cambia', differenze(altro, tutti.find((c) => c.id === 'k14-json-altro')));
          t.attesa('i dati importati sono identici (a parte id e date)', nuovo ? differenze(scritto, nuovo) : ['nessuna copia']);
          t.attesa('a schermo la scheda è identica', righeDiverse(schermo, await aSchermo()));
        });
      }
    } finally {
      fs.rmSync(cartella, { recursive: true, force: true });
    }
  },
};
