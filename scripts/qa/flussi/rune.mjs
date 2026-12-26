// Percorso 4: rune di armatura e scudo. Scendere di grado costa 0 (e «Compra» è spento: salva solo «Salva senza pagare»),
// salire costa la differenza; il nome si ricompone con il grado fra parentesi in Difesa, zaino e stampa.
// Attese: docs/report/qa-e1-7.md punto 7 (3100 mo da Resiliente a Resiliente (Superiore), 225 mo di scudo da Minore a
// Inferiore) e qa-e1-8.md punti 4-6 per i nomi (superano quelli di E1-7: niente «Grande», niente «Runa», niente inglese).
import { rame } from './motore.mjs';

const ORO = 100;
// Nome composto italiano: nome base, «+N», rune in un'unica parentesi (decisione del coordinatore, commit 8f430def6,
// docs/report/fix-qa-n257-testi.md; guardia src/utils/armorName.test.ts, che legge questa riga e la confronta con l'app).
const NOME_ARMATURA = 'Armatura di Cuoio +2 (Resiliente Superiore)';
const NOME_SCUDO = "Scudo d'Acciaio (Rinforzante Inferiore)";

export default {
  nome: 'rune',
  titolo: 'Rune: scendere costa 0, salire la differenza; nomi ricomposti in Difesa, zaino e stampa',
  async esegui(t) {
    const { page } = t;
    const pg0 = { ...t.fixture('QU-guerriero-L3.json'), id: 'k14-rune', level: 14, currency: { cp: 0, sp: 0, gp: 20000, pp: 0 }, equipment: [] };
    await t.apri(pg0);
    const monete = async () => rame((await t.pg()).currency);
    const finestra = (nome) => async () => {
      await t.tab('Difesa', 'defense');
      await page.getByRole('button', { name: nome }).filter({ visible: true }).first().click({ timeout: 10000 });
      await page.locator('.weapon-options-modal select.option-select').first().waitFor({ timeout: 10000 });
      await t.aspetta(400);
    };
    const opzioniArmatura = finestra(/Opzioni armatura/i);
    const opzioniScudo = finestra(/Opzioni scudo/i);
    /** La tendina che ha un'opzione col testo dato (le tendine non hanno nome): ne sceglie il valore. */
    const scegli = async (conOpzione, valore) => {
      const tutte = page.locator('.weapon-options-modal select.option-select');
      for (let i = 0; i < await tutte.count(); i++) {
        if ((await tutte.nth(i).locator('option').allTextContents()).some((x) => conOpzione.test(x))) { await tutte.nth(i).selectOption(valore); await t.aspetta(350); return; }
      }
      throw new Error('tendina non trovata: ' + conOpzione);
    };
    const compra = () => page.locator('.weapon-options-modal button.buy-btn');
    /** Salire: il pulsante dice il prezzo atteso, e dopo l'acquisto mancano esattamente quelle monete. */
    const sale = async (prezzoGp) => {
      t.uguale('il pulsante dice il prezzo della differenza', (await compra().innerText()).trim(), `Compra (${prezzoGp} mo)`);
      const prima = await monete();
      await compra().click({ timeout: 10000 });
      await t.aspetta(600);
      t.uguale('le monete calano della differenza', prima - await monete(), prezzoGp * ORO);
    };
    /** Scendere: «Compra (0 mo)» spento, «Salva senza pagare» salva e le monete restano. */
    const scende = async () => {
      t.uguale('il pulsante dice 0 mo', (await compra().innerText()).trim(), 'Compra (0 mo)');
      t.vero('«Compra» è spento', await compra().isDisabled(), '«Compra» è acceso');
      const prima = await t.pg();
      await page.locator('.weapon-options-modal button.give-btn').click({ timeout: 10000 });
      await t.aspetta(600);
      const dopo = await t.pg();
      t.uguale('le monete non cambiano', rame(dopo.currency), rame(prima.currency));
      t.vero('«Salva senza pagare» salva la scelta', JSON.stringify(dopo.equipment) !== JSON.stringify(prima.equipment), 'lo zaino salvato non è cambiato');
    };

    await t.passo('armatura e scudo gratis', async () => {
      await t.tab('Difesa', 'defense');
      for (const [bottone, nome] of [[/Equipaggia armatura/, 'Armatura di Cuoio'], [/Equipaggia scudo/, "Scudo d'Acciaio"]]) {
        await t.clic('button.equip-btn', bottone);
        await page.locator('.modal-overlay').last().getByText(nome, { exact: true }).first().click({ timeout: 10000 });
        await t.aspetta(400);
        await t.clic('.modal-overlay button.give-btn');
      }
      t.uguale('«Aggiungi gratis» non tocca le monete', await monete(), 20000 * ORO);
    });

    await t.passo('armatura: prima runa resiliente (prezzo intero)', async () => {
      await opzioniArmatura();
      await scegli(/Runa Resiliente \(Liv/, '1');
      await sale(340);
    });
    await t.passo('armatura: salire a Resiliente (Superiore)', async () => {
      await opzioniArmatura();
      await scegli(/Runa Resiliente \(Liv/, '2');
      await sale(3100);
    });
    await t.passo('armatura: scendere a Resiliente', async () => {
      await opzioniArmatura();
      await scegli(/Runa Resiliente \(Liv/, '1');
      await scende();
    });
    await t.passo('scudo: Rinforzante Minore e poi Inferiore', async () => {
      await opzioniScudo();
      await scegli(/Rinforzante.*Inferiore|\(Inferiore\)/i, '1');
      const primo = (await compra().innerText()).trim();
      t.uguale('la prima runa Rinforzante costa il prezzo intero', primo, 'Compra (75 mo)');
      await compra().click({ timeout: 10000 });
      await t.aspetta(600);
      await opzioniScudo();
      await scegli(/\(Inferiore\)/i, '2');
      await sale(225);
    });
    await t.passo('scudo: scendere a Minore e tornare a Inferiore', async () => {
      await opzioniScudo();
      await scegli(/\(Inferiore\)/i, '1');
      await scende();
      await opzioniScudo();
      await scegli(/\(Inferiore\)/i, '2');
      await page.locator('.weapon-options-modal button.give-btn').click({ timeout: 10000 });
      await t.aspetta(600);
    });

    await t.passo('nomi ricomposti', async () => {
      await opzioniArmatura();
      await scegli(/Runa di Potenziamento dell'Armatura \+2|\+2 \(Liv/, '2');
      await scegli(/Runa Resiliente \(Liv/, '2');
      await page.locator('.weapon-options-modal button.give-btn').click({ timeout: 10000 });
      await t.aspetta(600);
      const guasti = (testo) => [...new Set((testo.match(/Grande Resiliente|Runa (Resiliente|Potenza)[^()]*Armatura di Cuoio|Leather Armor|Steel Shield/g) || []))];
      const controlla = (dove, testo) => {
        t.vero(`${dove}: il nome dell'armatura è ricomposto`, testo.includes(NOME_ARMATURA), `non c'è «${NOME_ARMATURA}»`);
        t.vero(`${dove}: lo scudo porta il grado della runa Rinforzante`, testo.includes(NOME_SCUDO), `non c'è «${NOME_SCUDO}»`);
        t.attesa(`${dove}: nessun nome vecchio o inglese`, guasti(testo));
      };
      await t.tab('Difesa', 'defense');
      controlla('Difesa', await t.testo(t.mobile ? '.mobile-sheet-content' : '.main-content-area'));
      await t.tab('Equipaggiamento', 'gear');
      controlla('zaino', await t.testo(t.mobile ? '.mobile-sheet-content' : '.main-content-area'));
      await page.goto(`${t.BASE}/sheet/${pg0.id}/print`);
      await page.locator('.print-sheet-root').waitFor({ timeout: 30000 });
      await t.aspetta(1500);
      controlla('stampa', await t.testo('.print-sheet-root'));
    });
  },
};
