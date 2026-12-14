// Percorso 7: il tracker del GM con la sessione finta scrivibile: creature dal bestiario, iniziativa, turni, condizioni e PF.
// Attese: righe numerate con PF e CA della creatura; l'ordine segue l'iniziativa; il giro dei turni segue l'ordine e al ritorno
// sale il round; Spaventato scende di 1 alla fine del turno di chi lo ha e «Turno precedente» lo rimette (B475 e le prove di
// SessionPanel.turnEnd); B473 («−» e «+» a campo vuoto valgono 1 PF, il segnaposto non sembra un valore); numero + Invio
// toglie PF come «Danno» e il campo si chiude (docs/report/fix-ux-gm.md, UX-04 e B3, e CombatantStatsEditorFocus.test.tsx);
// ricaricando non si perde niente.
// La sessione è quella finta: scritture, coda e regole di Firestore non si provano (vedi sessione-finta.mjs). «Tira
// iniziativa» non è coperta: qui l'iniziativa si scrive a mano.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { T } from './motore.mjs';
import { CHIAVE_SCENA, memoriaSessione, scenaGM } from '../sessione-finta.mjs';

const QA = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const liscio = (s) => String(s || '').replace(/\s+/g, ' ').trim();

export default {
  nome: 'gm',
  titolo: 'GM: creature dal bestiario, iniziativa, turni, condizioni e PF',
  vps: ['desktop'], // il tracker del GM si usa dal computer; il telefono è coperto da qa:lingua-layout
  async esegui(t) {
    const { page } = t;
    const bestiario = JSON.parse(fs.readFileSync(path.join(QA, 'gm', 'bestiario.json'), 'utf8'));
    const creatura = bestiario[0];
    const nome = creatura.nameIt || creatura.name;
    const [UNO, DUE] = [`${nome} 1`, `${nome} 2`];
    const base = scenaGM(bestiario);
    const scena = { ...base, mutabile: true, sessione: { ...base.sessione, monsters: [], currentTurn: '', round: 1 } };

    const sessione = async () => { await t.aspetta(500); return page.evaluate((k) => JSON.parse(localStorage.getItem(k)).sessione, CHIAVE_SCENA); };
    const mostro = async (n) => (await sessione()).monsters.find((m) => m.name === n);
    const riga = (n) => page.locator('.gm-combatant-row').filter({ has: page.locator('.gm-combatant-name', { hasText: new RegExp(`^\\s*${n}\\s*$`) }) });
    const ordine = async () => (await page.locator('.gm-combatant-row .gm-combatant-name').allInnerTexts()).map(liscio);
    const apri = async () => {
      await page.goto(`${t.BASE}/gm/monsters?tab=combat`);
      await page.locator('.gm-combatant-row').first().waitFor({ timeout: 60000 });
      await t.aspetta(1500);
    };
    /** Nome di chi ha il turno, dallo stato salvato (i giocatori hanno l'uid come id). */
    const diTurno = async () => {
      const s = await sessione();
      return s.monsters.find((m) => m.id === s.currentTurn)?.name || scena.membri.find((m) => m.uid === s.currentTurn)?.characterName || s.currentTurn;
    };
    const avanti = async () => { await page.locator('.gm-next-turn-btn').filter({ visible: true }).first().click(T); await t.aspetta(600); };

    await t.passo('apri il tracker', async () => {
      await t.memoria([], { ...memoriaSessione(scena), 'pf2e-gm-monsters': JSON.stringify(bestiario) });
      await apri();
      t.uguale('il tracker parte coi soli tre giocatori', (await ordine()).length, 3);
    });

    await t.passo('aggiungi due copie di una creatura', async () => {
      await page.locator('button', { hasText: /^\s*Creatura\s*$/ }).filter({ visible: true }).first().click(T);
      const pannello = page.locator('.gm-add-creature-panel');
      await pannello.locator('input.gm-add-creature-search').fill(nome);
      await pannello.locator('input.gm-copies-input').first().fill('2');
      await pannello.locator('button.gm-add-creature-add').first().click(T);
      await t.aspetta(900);
      await pannello.getByRole('button', { name: 'Chiudi' }).click(T);
      const aggiunte = (await sessione()).monsters;
      t.uguale('due righe numerate', aggiunte.map((m) => m.name), [UNO, DUE]);
      t.uguale('PF, CA e iniziativa della creatura', aggiunte.map((m) => [m.hp?.value, m.hp?.max, m.ac, m.total]), [1, 2].map(() => [creatura.hp, creatura.hp, creatura.ac, 0]));
      t.uguale('il tracker le mostra in fondo', (await ordine()).slice(3), [UNO, DUE]);
    });

    await t.passo('iniziativa scritta a mano', async () => {
      await riga(DUE).locator('button.gm-initiative-score-pill').click(T);
      await riga(DUE).locator('.gm-score-input').fill('25');
      await riga(DUE).locator('.gm-score-save').click(T);
      await t.aspetta(700);
      t.uguale('si salva solo sulla riga scelta', (await sessione()).monsters.map((m) => [m.name, m.total]).sort(), [[UNO, 0], [DUE, 25]]);
      t.uguale('l\'ordine segue l\'iniziativa', await ordine(), [DUE, ...scena.membri.map((m) => m.characterName), UNO]);
    });

    const condizione = async (bersaglio, quale, valore) => {
      await riga(bersaglio).locator('button.gm-condition-add').filter({ visible: true }).first().click(T);
      const finestra = page.locator('.condition-browser-modal');
      await finestra.getByText(quale, { exact: true }).first().click(T);
      if (valore !== undefined) await finestra.locator('input:not([placeholder^="Cerca"])').first().fill(String(valore));
      await finestra.locator('button.add-btn').first().click(T);
      await finestra.waitFor({ state: 'detached', timeout: 5000 }).catch(async () => finestra.locator('button.modal-close').click(T));
      await t.aspetta(600);
    };
    // solo il nome della pastiglia: sotto può avere la nota «Implica anche: …», voluta
    const pastiglie = async (n) => (await riga(n).locator('.gm-condition-chip-label').allInnerTexts()).map(liscio);

    await t.passo('condizioni a una creatura e a un giocatore', async () => {
      await condizione(UNO, 'Spaventato', 2);
      await condizione('Merisiel', 'Prono');
      t.uguale('la creatura ha Spaventato 2 salvato', (await mostro(UNO)).conditions, [{ id: 'frightened', value: 2 }]);
      t.uguale('l\'altra copia non ne ha', (await mostro(DUE)).conditions || [], []);
      t.uguale('il giocatore ha Prono salvato', (await sessione()).playerConditions, { p2: [{ id: 'prone' }] });
      t.uguale('le righe mostrano le pastiglie', [await pastiglie(UNO), await pastiglie('Merisiel'), await pastiglie(DUE)], [['Spaventato 2'], ['Prono'], []]);
    });

    await t.passo('un giro di turni, fine turno e turno precedente', async () => {
      const attesi = await ordine();
      const visti = [];
      for (let i = 0; i < attesi.length; i++) { await avanti(); visti.push(await diTurno()); }
      t.uguale('il turno segue l\'ordine mostrato', visti, attesi);
      t.uguale('il round è ancora il primo', (await sessione()).round, 1);
      const spaventato = async () => (await mostro(UNO)).conditions?.find((c) => c.id === 'frightened')?.value;
      t.uguale('Spaventato non scende prima della fine del suo turno', await spaventato(), 2);
      await avanti();
      t.uguale('dopo l\'ultimo si torna al primo', await diTurno(), attesi[0]);
      t.uguale('e il round sale', (await sessione()).round, 2);
      t.uguale('alla fine del suo turno Spaventato scende di 1', await spaventato(), 1);
      await page.locator('button', { hasText: /^\s*Turno precedente\s*$/ }).filter({ visible: true }).first().click(T);
      await t.aspetta(700);
      t.uguale('«Turno precedente» torna a chi c\'era', [await diTurno(), (await sessione()).round], [attesi.at(-1), 1]);
      t.uguale('e rimette Spaventato', await spaventato(), 2);
      await avanti();
      t.uguale('ripassando scende di nuovo di 1, non di 2', await spaventato(), 1);
      t.uguale('Prono resta al giocatore', (await sessione()).playerConditions, { p2: [{ id: 'prone' }] });
    });

    await t.passo('PF della creatura dal riquadro', async () => {
      const barra = riga(UNO).locator('button.gm-hp-bar');
      const riquadro = riga(UNO).locator('.gm-hp-popover');
      const campo = riquadro.locator('input');
      const meno = riquadro.locator('button.gm-hp-sign').nth(0), piu = riquadro.locator('button.gm-hp-sign').nth(1);
      const pf = async () => (await mostro(UNO)).hp.value;
      const aperto = async () => { await t.aspetta(500); return riquadro.isVisible(); };
      const apriRiquadro = async () => { if (!(await aperto())) { await barra.click(T); await campo.waitFor(T); } };
      const pieni = creatura.hp;
      await apriRiquadro();
      t.vero('il segnaposto non sembra un valore (B473)', !/\d/.test(await campo.getAttribute('placeholder') || ''), `segnaposto «${await campo.getAttribute('placeholder')}»`);
      await meno.click(T);
      t.uguale('«−» a campo vuoto toglie 1 PF (B473)', await pf(), pieni - 1);
      t.vero('e il riquadro resta aperto per ripetere', await aperto(), 'si è chiuso');
      await piu.click(T);
      t.uguale('«+» a campo vuoto rende 1 PF (B473)', await pf(), pieni);
      await campo.fill('4');
      await campo.press('Enter');
      t.uguale('numero + Invio toglie quei PF una volta sola', await pf(), pieni - 4);
      t.vero('numero + Invio chiude il riquadro, come il pulsante «Danno»', !(await aperto()), 'il riquadro è ancora aperto');
      await apriRiquadro();
      await campo.fill('3');
      await piu.click(T);
      t.uguale('numero + «Cura» rende quei PF', await pf(), pieni - 1);
      t.vero('e chiude il riquadro', !(await aperto()), 'il riquadro è ancora aperto');
      t.uguale('l\'altra copia è intatta', (await mostro(DUE)).hp.value, pieni);
      t.vero('la barra mostra i PF salvati', liscio(await barra.innerText()).includes(`${pieni - 1}/${pieni}`), `barra «${liscio(await barra.innerText())}»`);
    });

    await t.passo('togli una condizione', async () => {
      await riga('Merisiel').locator('.gm-condition-remove').first().click(T);
      await t.aspetta(700);
      t.uguale('il giocatore non ha più condizioni', (await sessione()).playerConditions?.p2 || [], []);
      t.uguale('la creatura tiene la sua', await pastiglie(UNO), ['Spaventato 1']);
    });

    await t.passo('ricarica: niente perso', async () => {
      const prima = { sessione: await sessione(), ordine: await ordine() };
      await apri();
      t.uguale('l\'ordine è lo stesso', await ordine(), prima.ordine);
      const s = await sessione();
      t.uguale('creature, PF e condizioni sono gli stessi', s.monsters, prima.sessione.monsters);
      t.uguale('turno e round sono gli stessi', [s.currentTurn, s.round], [prima.sessione.currentTurn, prima.sessione.round]);
      t.uguale('la pastiglia e i PF si rivedono', [await pastiglie(UNO), liscio(await riga(UNO).locator('button.gm-hp-bar').innerText()).includes(`${creatura.hp - 1}/${creatura.hp}`)], [['Spaventato 1'], true]);
    });

    await t.passo('rimuovi una copia', async () => {
      await riga(DUE).locator('button.gm-row-toggle').filter({ visible: true }).first().click(T);
      t.dialogoPrevisto(/Rimuov|Elimin/i);
      await riga(DUE).locator('.gm-remove-entry-btn').click(T);
      await t.aspetta(900);
      t.uguale('resta solo l\'altra copia, col suo nome', (await sessione()).monsters.map((m) => m.name), [UNO]);
      t.uguale('e il tracker la mostra con i giocatori', (await ordine()).length, 4);
    });
  },
};
