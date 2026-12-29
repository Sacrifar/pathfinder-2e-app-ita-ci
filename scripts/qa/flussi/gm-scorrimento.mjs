// Percorso GM al telefono (G12 del confronto audit-bug, riga C23): con il riquadro dei PF aperto e la sua barra scorsa fuori
// schermo, Esc chiude il riquadro e NON sposta la pagina. È la nota «QA #310» di docs/HANDOFF.md; stessa riga di codice del
// difetto dell'Invio (closeField → barRef.focus()). fix-qa-307: scorrendo col dito il riquadro resta aperto.
// È un percorso a parte (non un passo di `gm`) perché gira solo a 375, e l'elenco noto conta le attese per percorso@larghezza.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './motore.mjs';
import { memoriaSessione, scenaGM } from '../sessione-finta.mjs';

const QA = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const QUANTI = 14;

export default {
  nome: 'gm-scorrimento',
  titolo: 'GM al telefono: Esc nel riquadro PF con la barra fuori schermo non sposta la pagina',
  vps: ['mobile'],
  async esegui(t) {
    const { page } = t;
    const bestiario = JSON.parse(fs.readFileSync(path.join(QA, 'gm', 'bestiario.json'), 'utf8'));
    const base = scenaGM(bestiario);
    const mostri = Array.from({ length: QUANTI }, (_, i) => ({
      id: `k14-g12-${i}`, name: `Goblin ${i + 1}`, total: 40 - i, isMonster: true, dex: 2, order: i,
      monsterId: bestiario[0].id, hp: { value: 12, max: 12, temp: 0 }, ac: 16,
    }));
    const scena = { ...base, mutabile: true, sessione: { ...base.sessione, monsters: mostri, currentTurn: mostri[0].id, round: 1 } };

    const riga = (nome) => page.locator('.gm-combatant-row').filter({ has: page.locator('.gm-combatant-name', { hasText: new RegExp(`^\\s*${nome}\\s*$`) }) });
    const barra = () => riga('Goblin 2').locator('button.gm-hp-bar');
    const riquadro = () => riga('Goblin 2').locator('.gm-hp-popover');
    /** Chi scorre (la pagina o un contenitore della lista), dove si trova e dove sta la barra rispetto allo schermo. */
    const misura = () => barra().evaluate((b) => {
      let el = b.parentElement;
      while (el && el !== document.body && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
      const scorre = el && el !== document.body && el !== document.documentElement ? el : document.scrollingElement;
      const r = b.getBoundingClientRect();
      return { chi: scorre === document.scrollingElement ? 'pagina' : String(scorre.className).split(' ')[0], posizione: Math.round(scorre.scrollTop), finestra: Math.round(window.scrollY), alto: Math.round(r.top), basso: Math.round(r.bottom), schermo: window.innerHeight };
    });

    await t.passo('apri il tracker al telefono', async () => {
      await t.memoria([], { ...memoriaSessione(scena), 'pf2e-gm-monsters': JSON.stringify(bestiario) });
      await page.goto(`${t.BASE}/gm/monsters?tab=combat`);
      await page.locator('.gm-combatant-row').first().waitFor({ timeout: 60000 });
      await t.aspetta(1500);
      t.vero('il tracker mostra tutte le creature', (await page.locator('.gm-combatant-row button.gm-hp-bar').count()) === QUANTI, 'mancano delle righe con i PF');
    });

    await t.passo('Esc con la barra dei PF fuori schermo (QA #310)', async () => {
      await barra().click(T);
      const campo = riquadro().locator('input');
      await campo.waitFor(T);
      await t.aspetta(600);
      // si scorre da codice, come col dito: i clic di Playwright riporterebbero la barra in vista
      await barra().evaluate((b) => {
        let el = b.parentElement;
        while (el && el !== document.body && !(el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
        const scorre = el && el !== document.body && el !== document.documentElement ? el : document.scrollingElement;
        scorre.scrollTop += b.getBoundingClientRect().bottom + 500;
      });
      await t.aspetta(600);
      const prima = await misura();
      // Premesse: senza queste la prova non dice niente, quindi il percorso si interrompe
      if (!(prima.posizione > 0 && (prima.basso < 0 || prima.alto > prima.schermo))) throw new Error(`la barra non è fuori schermo: ${JSON.stringify(prima)}`);
      if (!(await riquadro().isVisible())) throw new Error('scorrendo il riquadro si è chiuso: non si può provare Esc');
      if (!(await campo.evaluate((e) => e === document.activeElement))) throw new Error('il campo ha perso il focus scorrendo: Esc non arriverebbe al riquadro');
      await page.keyboard.press('Escape');
      await t.aspetta(900);
      const dopo = await misura();
      t.vero('Esc chiude il riquadro', !(await riquadro().isVisible()), 'il riquadro è ancora aperto');
      t.vero('Esc non sposta la pagina', dopo.posizione === prima.posizione && dopo.finestra === prima.finestra,
        `lo scorrimento (${prima.chi}) passa da ${prima.posizione} a ${dopo.posizione} px (finestra da ${prima.finestra} a ${dopo.finestra})`);
    });
  },
};
