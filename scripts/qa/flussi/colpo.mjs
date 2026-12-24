// Percorso 8: il tiro di un Colpo con le spunte, da giocatore in sessione: titolo, formula e registro dei tiri.
// Attese (qa-e1-7 §4 e «Controllo in più»; fix-qa-e1-7): il titolo nomina la spunta entrata nel tiro, la formula ne somma il
// bonus, la spunta vale per UN tiro che la riguarda (quella del danno non si consuma col tiro per colpire e viceversa), passando
// a un'altra scheda e tornando senza ricaricare le spunte sono spente, e il registro della sessione riporta gli stessi titoli,
// formule e totali, una carta per tiro.
// I dadi sono casuali: si confrontano fra loro dado, modificatore, totale e testi, mai un numero fisso. La sessione è quella
// finta scrivibile: la coda dei tiri e Firestore non si provano (vedi sessione-finta.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './motore.mjs';
import { CHIAVE_SCENA, memoriaSessione, scenaGiocatore } from '../sessione-finta.mjs';

const QA = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BERSAGLIO = 'Trucidare';
const APERTURA = 'Apertura Opportuna';
const liscio = (s) => String(s || '').replace(/\s+/g, ' ').trim();

export default {
  nome: 'colpo',
  titolo: 'Un Colpo con le spunte: titolo, formula, spunte consumate e registro della sessione',
  async esegui(t) {
    const { page } = t;
    const personaggio = t.fixture('Q28-guerriero-spunte-bersaglio-L18.json');
    const altro = { ...structuredClone(personaggio), id: 'qa-flussi-colpo-secondo', name: 'Secondo QA' };
    const bestiario = JSON.parse(fs.readFileSync(path.join(QA, 'gm', 'bestiario.json'), 'utf8'));
    const scena = { ...scenaGiocatore(bestiario, personaggio.id), mutabile: true };
    const tiriIniziali = scena.tiri.length;

    const carta = () => page.locator('.weapon-card').filter({ has: page.locator('.weapon-name', { hasText: /^Spada d'Arme$/ }) }).filter({ visible: true }).first();
    const spunta = (testo) => carta().locator('label.optional-tick', { hasText: testo }).locator('input');
    const accese = async () => [await spunta(APERTURA).isChecked(), await spunta(BERSAGLIO).isChecked()];
    const attacco = async () => {
      const m = liscio(await carta().locator('.attack-btn.main-attack').first().getAttribute('aria-label')).match(/([+-]\d+)$/);
      if (!m) throw new Error('il pulsante del Colpo non dice il bonus per colpire');
      return Number(m[1]);
    };
    const tiriInScena = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).tiri, CHIAVE_SCENA);
    const apriArmi = async () => { await t.tab('Armi', 'offense'); await carta().waitFor(T); };
    /** Va a un altro indirizzo dentro l'app, senza ricaricare la pagina. */
    const vai = async (percorso) => {
      await page.evaluate((p) => { window.__senzaRicarica ??= true; history.pushState({}, '', p); window.dispatchEvent(new PopStateEvent('popstate')); }, percorso);
      await t.aspetta(1200);
    };

    const fatti = []; // i tiri, come li ha mostrati la finestra dei dadi
    /** Apre la finestra del Colpo, preme `pulsante` e aspetta il risultato e il tiro nel registro. */
    const tira = async (pulsante) => {
      const prima = (await tiriInScena()).length;
      await carta().locator('.attack-btn.main-attack').first().click(T);
      const b = page.locator(`.dice-box-panel ${pulsante}`).first();
      await b.waitFor(T);
      await t.aspetta(900);
      await b.click(T);
      await page.locator('.dice-box-total').first().waitFor({ timeout: 45000 });
      await page.waitForFunction(([k, n]) => JSON.parse(localStorage.getItem(k)).tiri.length > n, [CHIAVE_SCENA, prima], { timeout: 45000 });
      await t.aspetta(700);
      const titolo = liscio(await page.locator('.dice-roll-label').first().innerText());
      const icone = await page.locator('.dice-roll-label .damage-type-icon').evaluateAll((e) => e.map((x) => x.getAttribute('title')));
      const totale = Number(liscio(await page.locator('.dice-box-total').first().innerText()).match(/\d+/)?.[0]);
      const modificatore = Number(liscio(await page.locator('.modifier-result').first().innerText()).replace(/\s/g, ''));
      await page.locator('.dice-box-close').first().click(T);
      await t.aspetta(600);
      const tiro = { titolo, icone, totale, modificatore, nuovi: (await tiriInScena()).length - prima };
      fatti.push(tiro);
      t.uguale('nel registro entra un tiro solo', tiro.nuovi, 1);
      return tiro;
    };

    let base;
    await t.passo('apri la scheda in sessione', async () => {
      await t.memoria([personaggio, altro], memoriaSessione(scena));
      await t.scheda(personaggio.id);
      await apriArmi();
      base = await attacco();
      t.uguale('le spunte del Colpo partono spente', await accese(), [false, false]);
    });

    await t.passo('tiro per colpire con la spunta', async () => {
      await spunta(APERTURA).check(T);
      const r = await tira('button.weapon-action-btn.attack-btn');
      t.uguale('il titolo nomina la spunta', r.titolo, `Attacco: Spada d'Arme (+2 ${APERTURA})`);
      t.uguale('la formula somma i 2 della spunta al bonus della carta', r.modificatore, base + 2);
      t.uguale('la spunta vale per un tiro solo', await accese(), [false, false]);
    });

    await t.passo('tiro del danno con le due spunte accese', async () => {
      await spunta(APERTURA).check(T);
      await spunta(BERSAGLIO).check(T);
      const r = await tira('button.weapon-action-btn.damage-btn:not(.crit-btn)');
      t.vero('il titolo del danno dice arma e nota del bersaglio', r.titolo.startsWith("Tiro del danno: Spada d'Arme") && r.titolo.includes(`(${BERSAGLIO}:`), `titolo: «${r.titolo.slice(0, 120)}»`);
      t.vero('il titolo del danno non riporta la spunta del tiro per colpire', !r.titolo.includes(APERTURA), `titolo: «${r.titolo.slice(0, 120)}»`);
      t.uguale('il tipo di danno è l\'icona col nome italiano', r.icone, ['tagliente']);
      t.uguale('il danno consuma la sua spunta e lascia quella del tiro per colpire', await accese(), [true, false]);
      await spunta(APERTURA).uncheck(T);
    });

    await t.passo('secondo attacco (−5) senza spunte', async () => {
      const r = await tira('button.weapon-action-btn.attack-btn:nth-of-type(2)');
      t.uguale('la formula è il bonus della carta meno 5', r.modificatore, base - 5);
      t.vero('il titolo non porta spunte dei tiri precedenti', r.titolo.includes("Spada d'Arme") && !r.titolo.includes(APERTURA) && !r.titolo.includes(BERSAGLIO), `titolo: «${r.titolo.slice(0, 120)}»`);
    });

    await t.passo('il registro della sessione', async () => {
      await vai('/gm/session');
      const apri = page.locator('.gm-rolls-toggle').filter({ visible: true }).first();
      await apri.waitFor(T);
      if ((await apri.getAttribute('aria-expanded')) === 'false') { await apri.click(T); await t.aspetta(500); }
      await page.locator('.gm-roll-card').first().waitFor(T);
      const carte = await page.locator('.gm-roll-card').evaluateAll((els) => els.map((e) => ({
        cosa: e.querySelector('.gm-roll-what')?.innerText || '',
        formula: e.querySelector('.gm-roll-formula')?.innerText || '', totale: e.querySelector('.gm-roll-total')?.innerText || '',
        icone: [...e.querySelectorAll('.damage-type-icon')].map((x) => x.getAttribute('title')),
      })));
      t.uguale('una carta in più per ogni tiro', carte.length, tiriIniziali + fatti.length);
      const nuove = carte.slice(0, fatti.length).reverse(); // il registro è dal più recente
      fatti.forEach((r, i) => {
        const c = nuove[i];
        const quale = `tiro ${i + 1}`;
        if (!c) { t.vero(`${quale}: c'è la sua carta`, false, 'carta mancante'); return; }
        t.uguale(`${quale}: il titolo è quello della finestra dei dadi`, liscio(c.cosa).replace(/^·\s*/, ''), r.titolo);
        t.uguale(`${quale}: le icone del danno sono le stesse`, c.icone, r.icone);
        t.uguale(`${quale}: il totale è quello della finestra`, Number(c.totale.match(/-?\d+/)?.[0]), r.totale);
        const m = liscio(c.formula).match(/^1d(\d+)\s*([+-])\s*(\d+)\s*\[(\d+)\]$/);
        t.vero(`${quale}: la formula ha il modificatore della finestra e il dado torna col totale`,
          !!m && Number(m[2] + m[3]) === r.modificatore && Number(m[4]) + r.modificatore === r.totale,
          `formula «${c.formula}», modificatore ${r.modificatore}, totale ${r.totale}`);
      });
    });

    await t.passo('un\'altra scheda e ritorno senza ricaricare: spunte spente', async () => {
      await vai(`/sheet/${personaggio.id}`);
      await apriArmi();
      await spunta(APERTURA).check(T);
      await spunta(BERSAGLIO).check(T);
      await vai(`/sheet/${altro.id}`);
      await page.getByText('Secondo QA').first().waitFor(T);
      await apriArmi();
      t.uguale('sull\'altra scheda le spunte sono spente', await accese(), [false, false]);
      await vai(`/sheet/${personaggio.id}`);
      await apriArmi();
      t.uguale('tornando sulla prima sono spente', await accese(), [false, false]);
      t.vero('la pagina non si è mai ricaricata', await page.evaluate(() => window.__senzaRicarica === true), 'la pagina è stata ricaricata');
    });
  },
};
