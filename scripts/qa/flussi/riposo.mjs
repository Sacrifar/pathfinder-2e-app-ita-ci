// Percorso 5: slot, Punti Focalizzazione e usi giornalieri fra lancio, riposo breve e riposo lungo.
// Attese: la finestra Riposo (Player Core: «Ricentrarsi» ridà 1 Punto Focalizzazione; le preparazioni quotidiane ridanno slot,
// Punti Focalizzazione e risorse giornaliere, il riposo i PF pari a COS x livello, almeno 1 x livello); docs/report/qa-c5-spells.md
// punto 11; qa-giro-h-2.md: «Riposo lungo» è una scheda, il riposo avviene solo con «Esegui» (un QA ci è caduto). B704: dopo
// «Lancia» con uno slot un avviso dice quanti ne restano.
import { T } from './motore.mjs';

const modificatore = (punteggio) => Math.floor(((punteggio ?? 10) - 10) / 2);
const slotUsati = (pg) => Object.entries(pg.spellcasting?.spellSlots || {}).filter(([, s]) => s.used > 0).map(([r, s]) => `rango ${r}: ${s.used}`);

export default {
  nome: 'riposo',
  titolo: 'Riposo: slot, Punti Focalizzazione, usi giornalieri e PF fra lancio, riposo breve e lungo',
  async esegui(t) {
    const { page } = t;
    const bardo = t.fixture('G-bardo-composizioni-L5.json');
    bardo.hitPoints = { ...bardo.hitPoints, current: bardo.hitPoints.max - 30 };

    const incantesimi = async (sottoScheda) => {
      await t.tab('Incantesimi', 'spells');
      if (sottoScheda) await t.clic('button.subtab-btn', sottoScheda);
    };
    const lancia = async (selettore) => { await page.locator(selettore).filter({ visible: true }).first().click(T); await t.aspetta(500); };
    const apriRiposo = async () => {
      if (t.mobile) { await t.tab('', 'defense'); await t.clic('button.mobile-wide-button', /Riposo/); }
      else await t.clic('.survival-action-btn', /Riposo/);
      await page.locator('.rest-modal-container').waitFor(T);
      await t.aspetta(400);
    };
    const chiudiRiposo = async () => { if (await page.locator('.rest-modal-container').count()) await t.clic('.rest-modal-container button.modal-close'); };
    const riposoLungo = async () => {
      await apriRiposo();
      await t.clic('.rest-modal-container button.modal-tab', /Riposo lungo/);
      await t.clic('.rest-modal-container button', /Esegui Riposo Lungo/);
      await t.aspetta(800);
      await chiudiRiposo();
    };

    await t.apri(bardo);
    const inizio = await t.pg();
    const fuocoMax = inizio.spellcasting.focusPool.max;

    await t.passo('lancio con uno slot', async () => {
      await incantesimi();
      await lancia('.spell-cast-btn:not(.focus-spell):not(.innate-spell):not([disabled])');
      const avviso = await page.locator('.action-notice').allInnerTexts();
      const dopo = await t.pg();
      t.uguale('si spende uno slot', slotUsati(dopo).length, 1);
      t.vero('un avviso dice quanti slot restano (B704)', /slot/i.test(avviso.join(' ')), `avvisi: «${avviso.join(' ').slice(0, 80)}»`);
    });

    await t.passo('lancio di focalizzazione', async () => {
      await incantesimi(/focalizzazione/i);
      await lancia('.spell-cast-btn.focus-spell:not([disabled])');
      t.uguale('si spende un Punto Focalizzazione', (await t.pg()).spellcasting.focusPool.current, fuocoMax - 1);
    });

    await t.passo('riposo breve: Ricentrarsi', async () => {
      const prima = await t.pg();
      await apriRiposo();
      await t.clic('.rest-modal-container button.rest-action-btn', /^\s*Rifocalizzare\s*$/);
      await t.aspetta(600);
      await chiudiRiposo();
      const dopo = await t.pg();
      t.uguale('torna un Punto Focalizzazione', dopo.spellcasting.focusPool.current, Math.min(fuocoMax, prima.spellcasting.focusPool.current + 1));
      t.uguale('gli slot spesi restano spesi', slotUsati(dopo), slotUsati(prima));
      t.uguale('i PF non cambiano', dopo.hitPoints.current, prima.hitPoints.current);
    });

    await t.passo('scheda «Riposo lungo» senza eseguire', async () => {
      await incantesimi(/focalizzazione/i);
      await lancia('.spell-cast-btn.focus-spell:not([disabled])');
      const prima = await t.pg();
      await apriRiposo();
      await t.clic('.rest-modal-container button.modal-tab', /Riposo lungo/);
      await chiudiRiposo();
      const dopo = await t.pg();
      t.uguale('aprire la scheda e chiudere non riposa', { s: slotUsati(dopo), f: dopo.spellcasting.focusPool.current, pf: dopo.hitPoints.current }, { s: slotUsati(prima), f: prima.spellcasting.focusPool.current, pf: prima.hitPoints.current });
    });

    await t.passo('esegui il riposo lungo', async () => {
      const prima = await t.pg();
      const attesi = Math.min(prima.hitPoints.max, prima.hitPoints.current + Math.max(1, modificatore(prima.abilityScores.con)) * prima.level);
      await riposoLungo();
      const dopo = await t.pg();
      t.attesa('tutti gli slot tornano', slotUsati(dopo));
      t.uguale('i Punti Focalizzazione tornano al massimo', dopo.spellcasting.focusPool.current, fuocoMax);
      t.uguale('i PF tornano di COS x livello (almeno 1 x livello)', dopo.hitPoints.current, attesi);
    });

    await t.passo('usi giornalieri di un incantesimo innato', async () => {
      const genio = t.fixture('Q23b-guerriero-innati-focus-L14.json');
      await t.apri(genio);
      const spesi = (pg) => pg.spellcasting.innateSpells.filter((s) => s.maxUses && s.uses < s.maxUses).map((s) => `${s.source}: ${s.uses}/${s.maxUses}`);
      const aperto = await t.pg();
      t.attesa('all\'inizio gli usi sono pieni', spesi(aperto));
      await incantesimi(/innati/i);
      await lancia('.spell-cast-btn.innate-spell:not([disabled])');
      t.uguale('«Lancia» spende un uso giornaliero', spesi(await t.pg()).length, 1);
      await riposoLungo();
      t.attesa('il riposo lungo ridà gli usi giornalieri', spesi(await t.pg()));
    });
  },
};
