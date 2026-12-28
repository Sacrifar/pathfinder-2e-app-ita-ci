// Percorso 3: inventario. «Compra» su un oggetto già posseduto (armi e scudi), monete insufficienti, «Riponi», «Aggiungi
// gratis», «Scambia» e i PF dello scudo. Attese: docs/report/qa-e1-7.md (Monete e «Fuori lista» 1), qa-e1-8.md (punti 1-2 e
// «Fuori lista» 1), fix-qa-e1-7.md §1 e fix-qa-e1-8-scudi.md. Bug: B731 («Compra» toglie le monete e non aggiunge niente),
// B732 («Scambia» perde i danni dello scudo che esce), B272 («Riponi» perde i PF).
// Stati dell'inventario (G1 del confronto audit-bug, righe A2, A6, C11), con l'invariante di fix-qa-e1-8-scudi.md: quando lo
// slot cambia, per qualunque strada, l'oggetto che esce ha ESATTAMENTE una voce nello zaino, con un instanceId suo e i suoi PF;
// se non l'aveva, la riceve; la barriera di Luce Solida non diventa un oggetto. Ogni scenario riparte da una scheda seminata e
// si interrompe se la premessa non c'è più. Due copie SENZA copia fissata non si provano qui: al caricamento
// `migrateCharacter` fissa la prima (ShieldHpOnSlotChange.dom.test.tsx le prova sulla funzione).
import { T, diffVoci, rame } from './motore.mjs';

const ARMA = 'Pugnale';
const SCUDO = "Scudo d'Acciaio";
const PREZZO_ARMA = 20; // 0,2 mo
const PREZZO_SCUDO = 200; // 2 mo

const ACCIAIO = { id: 'Yr9yCuJiAlFh3QEB', nome: SCUDO, pf: 20, prezzo: PREZZO_SCUDO };
const LEGNO = { id: 'ezVp13Uw8cWW08Da', nome: 'Scudo di Legno', pf: 12 };
const CUOIO = { id: '4tIVTg9wj56RrveA', nome: 'Armatura di Cuoio', prezzo: 200 };
const BORCHIATO = { id: 'ewQZ0VeL38v3qFnN', nome: 'Armatura di Cuoio Borchiato', prezzo: 300 };
const BARRIERA = /^hardlight-barrier/;
/** Gli slot della scheda Difesa, nell'ordine in cui stanno. */
const SLOT = { armatura: { n: 0, id: 'equippedArmor', copia: 'equippedArmorInstanceId' }, scudo: { n: 1, id: 'equippedShield', copia: 'equippedShieldInstanceId' } };

const nomi = (voci) => voci.map((e) => e.name);
const pfSalvati = (voce) => voce?.customization?.currentHP;
const partenza = (t) => ({ ...t.fixture('QU-guerriero-L3.json'), id: 'k14-inventario', currency: { cp: 0, sp: 0, gp: 100, pp: 0 }, equipment: [] });

/** Un acquisto «che aggiunge una copia»: monete scalate del prezzo, UNA voce nuova, nessuna di quelle di prima sparita. */
function attesaAcquisto(t, prima, dopo, prezzo) {
  const d = diffVoci(prima.equipment, dopo.equipment);
  t.uguale('le monete calano del prezzo', rame(prima.currency) - rame(dopo.currency), prezzo);
  t.attesa('c\'è una sola voce nuova nello zaino', d.nuove.length === 1 ? [] : [`voci nuove: ${d.nuove.length}`]);
  t.attesa('nessuna voce di prima sparisce', nomi(d.sparite));
  return d;
}

export default {
  nome: 'inventario',
  titolo: 'Inventario: Compra, Riponi, Aggiungi gratis, Scambia, monete e PF dello scudo',
  async esegui(t) {
    const { page } = t;
    const base = partenza(t);

    const browserArmi = async () => {
      await t.tab('Armi', 'offense');
      await t.clic('.weapons-panel button.header-btn');
      await page.locator('.weapon-browser-modal input').first().fill(ARMA);
      await t.aspetta(500);
      await page.locator('.weapon-browser-modal .weapon-item-name').getByText(ARMA, { exact: true }).first().click(T);
      await t.aspetta(400);
    };
    const chiudiArmi = async () => { if (await page.locator('.weapon-browser-modal').count()) await t.clic('.weapon-browser-modal .modal-close'); };
    const scegliScudo = async () => { await page.locator('.modal-overlay').last().getByText(SCUDO, { exact: true }).first().click(T); await t.aspetta(450); };
    await t.apri(base);

    let pg;
    await t.passo('primo acquisto di un\'arma', async () => {
      await browserArmi();
      await t.clic('.weapon-browser-modal button.buy-weapon-btn');
      await chiudiArmi();
      const dopo = await t.pg();
      const d = attesaAcquisto(t, base, dopo, PREZZO_ARMA);
      t.vero('l\'arma comprata arriva in mano', !!d.nuove[0]?.wielded, 'la voce nuova non è impugnata');
      pg = dopo;
    });

    await t.passo('Compra un\'arma già in mano (B731)', async () => {
      await browserArmi();
      await t.clic('.weapon-browser-modal button.buy-weapon-btn');
      await chiudiArmi();
      const dopo = await t.pg();
      const d = attesaAcquisto(t, pg, dopo, PREZZO_ARMA);
      t.vero('la copia nuova arriva in mano', !!d.nuove[0]?.wielded, 'nessuna voce nuova impugnata');
      t.attesa('le voci di prima restano identiche', d.cambiate.map((c) => c.prima.name));
      pg = dopo;
    });

    await t.passo('Riponi e «Aggiungi gratis»', async () => {
      await t.tab('Armi', 'offense');
      const quante = pg.equipment.filter((e) => e.wielded).length;
      await t.clic('.weapons-panel button.stow-weapon-btn');
      const riposta = await t.pg();
      t.uguale('«Riponi» lascia la voce nello zaino', riposta.equipment.length, pg.equipment.length);
      t.uguale('«Riponi» toglie dalla mano una sola arma', riposta.equipment.filter((e) => e.wielded).length, quante - 1);
      await browserArmi();
      await t.clic('.weapon-browser-modal button.give-weapon-btn');
      await chiudiArmi();
      const dopo = await t.pg();
      t.uguale('«Aggiungi gratis» riusa la copia: nessuna voce in più', dopo.equipment.length, riposta.equipment.length);
      t.uguale('«Aggiungi gratis» non tocca le monete', rame(dopo.currency), rame(riposta.currency));
      pg = dopo;
    });

    await t.passo('Compra uno scudo', async () => {
      await t.tab('Difesa', 'defense');
      await t.clic('button.equip-btn', /Equipaggia scudo/);
      await scegliScudo();
      await t.clic('.modal-overlay button.buy-btn');
      const dopo = await t.pg();
      attesaAcquisto(t, pg, dopo, PREZZO_SCUDO);
      t.uguale('lo scudo nuovo è intero', dopo.shieldState?.currentHp, 20);
      pg = dopo;
    });

    await t.passo('danni e «Compra» di uno scudo già imbracciato', async () => {
      await t.clic('button.hp-btn.damage', /−5/);
      const ferito = await t.pg();
      t.uguale('«−5» toglie 5 PF allo scudo', ferito.shieldState?.currentHp, 15);
      await page.locator('.shield-slot-content').getByText(SCUDO, { exact: true }).first().click(T);
      await t.aspetta(600);
      await scegliScudo();
      await t.clic('.modal-overlay button.buy-btn');
      const dopo = await t.pg();
      const d = attesaAcquisto(t, ferito, dopo, PREZZO_SCUDO);
      t.uguale('lo scudo comprato è imbracciato intero', dopo.shieldState?.currentHp, 20);
      const uscito = dopo.equipment.find((e) => ferito.equipment.some((x) => x.instanceId === e.instanceId) && e.id === d.nuove[0]?.id);
      t.uguale('i PF dello scudo che esce restano sulla sua voce', pfSalvati(uscito), 15);
      pg = dopo;
    });

    await t.passo('«Scambia» dallo zaino (B732)', async () => {
      await t.clic('button.hp-btn.damage', /−5/);
      await t.clic('button.hp-btn.damage', /−5/);
      const prima = await t.pg();
      t.uguale('lo scudo imbracciato è a 10 PF', prima.shieldState?.currentHp, 10);
      const scudi = prima.equipment.filter((e) => pfSalvati(e) === 15);
      if (scudi.length !== 1) throw new Error('lo scudo di scorta con 15 PF non c\'è: non si può scambiare');
      const inMano = prima.equipment.find((e) => e.id === scudi[0].id && e.instanceId !== scudi[0].instanceId);
      // nello zaino le due righe hanno lo stesso nome: si scambia con quella che porta in scena lo scudo da 15 PF
      const scambia = async (atteso) => {
        await t.tab('Equipaggiamento', 'gear');
        const righe = page.locator('.gear-item .gear-name, .gear-name').filter({ hasText: SCUDO });
        const totale = await righe.count();
        for (let i = totale - 1; i >= 0; i--) {
          await righe.nth(i).click(T);
          await t.aspetta(600);
          await t.clic('.swap-btn');
          if ((await t.pg()).shieldState?.currentHp === atteso) return true;
        }
        return false;
      };
      const entrato = await scambia(15);
      const dopo = await t.pg();
      t.vero('lo scudo che entra ha i suoi PF (15)', entrato, `PF imbracciati ${dopo.shieldState?.currentHp}`);
      t.uguale('i PF dello scudo che esce restano sulla sua voce', pfSalvati(dopo.equipment.find((e) => e.instanceId === inMano?.instanceId)), 10);
      t.uguale('lo scambio non crea né toglie voci', dopo.equipment.length, prima.equipment.length);
      t.uguale('lo scambio non tocca le monete', rame(dopo.currency), rame(prima.currency));
      const ritorno = await scambia(10);
      t.vero('rimesso con «Scambia», lo scudo torna con i suoi 10 PF (nessuna riparazione gratis)', ritorno, `PF imbracciati ${(await t.pg()).shieldState?.currentHp}`);
      pg = await t.pg();
    });

    await t.passo('«Riponi» lo scudo ed «Equipaggia» gratis', async () => {
      await t.tab('Difesa', 'defense');
      const prima = await t.pg();
      const pfPrima = prima.shieldState?.currentHp;
      await t.clic('.shield-slot-content button.stow-btn, button.stow-btn');
      const riposto = await t.pg();
      t.vero('«Riponi» salva i PF dello scudo sulla sua voce (B272)', riposto.equipment.some((e) => pfSalvati(e) === pfPrima), () => `PF sulle voci: ${riposto.equipment.map(pfSalvati).filter((x) => x !== undefined).join(', ') || 'nessuno'}`);
      await t.clic('button.equip-btn', /Equipaggia scudo/);
      await scegliScudo();
      await t.clic('.modal-overlay button.give-btn');
      const dopo = await t.pg();
      t.uguale('«Aggiungi gratis» di uno scudo posseduto non crea voci', dopo.equipment.length, riposto.equipment.length);
      t.uguale('«Aggiungi gratis» non tocca le monete', rame(dopo.currency), rame(riposto.currency));
      t.vero('torna imbracciato con i PF che aveva la sua copia', riposto.equipment.some((e) => pfSalvati(e) === dopo.shieldState?.currentHp), `PF imbracciati ${dopo.shieldState?.currentHp}`);
      pg = dopo;
    });

    await t.passo('monete insufficienti', async () => {
      const povero = { ...(await t.pg()), currency: { cp: 9, sp: 1, gp: 0, pp: 0 } };
      await t.apri(povero);
      const aperto = await t.pg(); // la copia di confronto è quella salvata dopo l'apertura (l'app normalizza la scheda)
      await browserArmi();
      const spento = await page.locator('.weapon-browser-modal button.buy-weapon-btn').isDisabled(T);
      t.vero('«Compra» è spento se le monete non bastano', spento, '«Compra» è acceso');
      await chiudiArmi();
      const dopo = await t.pg();
      t.uguale('monete e zaino restano identici', { m: dopo.currency, z: dopo.equipment }, { m: aperto.currency, z: aperto.equipment });
    });
  },
};

// ---- Stati dell'inventario (G1) ----
// Un percorso a parte, con il suo nome: l'elenco noto conta le attese per percorso@larghezza, e in modo normale questo gira solo
// a 1440 (circa un minuto e mezzo per larghezza; a 375 sono gli stessi DefensePanel e GearPanel): a 375 con AUDIT_FULL=1.
export const statiInventario = {
  nome: 'inventario-stati',
  titolo: 'Inventario, stati rari: slot senza voce, «Togli», oggetti mai posseduti, armature e barriera di Luce Solida',
  vps: ['desktop'],
  vpsCompleti: ['desktop', 'mobile'], // con AUDIT_FULL=1
  async esegui(t) {
    const { page } = t;
    const base = partenza(t);
    const slot =(quale) => page.locator('.equipment-slots .equipment-slot').nth(SLOT[quale].n);
    const nelloSlot = async (quale, selettore) => { await slot(quale).locator(selettore).filter({ visible: true }).first().click(T); await t.aspetta(600); };
    /** Apre il catalogo dallo slot (vuoto o pieno) e sceglie l'oggetto con «Aggiungi gratis» (`give`) o «Compra» (`buy`). */
    const dalCatalogo = async (quale, oggetto, come) => {
      await nelloSlot(quale, (await slot(quale).locator('.equipped-item').count()) ? '.equipped-item' : 'button.equip-btn');
      await page.locator('.modal-overlay').last().getByText(oggetto.nome, { exact: true }).first().click(T);
      await t.aspetta(450);
      await t.clic(`.modal-overlay button.${come}-btn`);
      return t.pg();
    };
    /** «Scambia» / «Equipaggia» dal dettaglio di un oggetto nello zaino. */
    const dalloZaino = async (nome) => {
      await t.tab('Equipaggiamento', 'gear');
      await page.locator('.gear-name').filter({ hasText: new RegExp(`^\\s*${nome}\\s*$`) }).filter({ visible: true }).first().click(T);
      await t.aspetta(600);
      await t.clic('.swap-btn');
      const dopo = await t.pg();
      await t.tab('Difesa', 'defense');
      return dopo;
    };
    const premessa = (condizione, quale) => { if (!condizione) throw new Error(`premessa persa: ${quale}`); };
    const diId = (c, o) => c.equipment.filter((e) => e.id === o.id);
    /** L'invariante: l'oggetto uscito dallo slot (`pf`: quelli che aveva lì, per gli scudi). */
    const attesaUscito = (chi, prima, dopo, oggetto, pf) => {
      const voci = diId(dopo, oggetto);
      t.uguale(`${chi}: ha esattamente le sue voci (una, se non ne aveva)`, voci.length, Math.max(1, diId(prima, oggetto).length));
      t.attesa(`${chi}: la voce ha un instanceId suo`, voci.filter((e) => !e.instanceId || dopo.equipment.filter((x) => x.instanceId === e.instanceId).length !== 1).map((e) => `${e.name}: instanceId ${e.instanceId ?? 'mancante'}`));
      if (pf !== undefined) t.vero(`${chi}: la voce ha i suoi PF`, voci.some((e) => pfSalvati(e) === pf), `PF sulle voci: ${voci.map((e) => pfSalvati(e) ?? 'nessuno').join(', ') || 'nessuna voce'} (attesi ${pf})`);
    };
    /** Un oggetto mai posseduto che entra: una voce sua, ed è quella nello slot. */
    const attesaNuovo = (chi, quale, dopo, oggetto) => {
      const voci = diId(dopo, oggetto);
      t.uguale(`${chi}: riceve una voce, una sola`, voci.length, 1);
      t.vero(`${chi}: lo slot punta alla sua voce`, dopo[SLOT[quale].id] === oggetto.id && !!voci[0]?.instanceId && dopo[SLOT[quale].copia] === voci[0].instanceId,
        `slot ${dopo[SLOT[quale].id]}, copia ${dopo[SLOT[quale].copia] ?? 'nessuna'}, voce ${voci[0]?.instanceId ?? 'senza instanceId'}`);
      if (quale === 'scudo') t.uguale(`${chi}: entra con i PF pieni`, dopo.shieldState?.currentHp, oggetto.pf);
    };

    const pulito = { ...base, equippedArmor: undefined, equippedArmorInstanceId: undefined, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined, equipment: [], armorClass: { ...base.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 } };
    /** Scudo (a 11 PF) e armatura negli slot SENZA voce nello zaino: la scheda salvata da una versione vecchia. */
    const senzaVoce = async (id, zaino = []) => {
      await t.apri({ ...pulito, id: `k14-inventario-${id}`, equipment: zaino, equippedShield: ACCIAIO.id, shieldState: { currentHp: 11, raised: false }, equippedArmor: CUOIO.id, armorClass: { ...pulito.armorClass, acBonus: 1, dexCap: 4 } });
      await t.tab('Difesa', 'defense');
      const c = await t.pg();
      premessa(c.equippedShield === ACCIAIO.id && c.equippedArmor === CUOIO.id && c.shieldState?.currentHp === 11 && !diId(c, ACCIAIO).length && !diId(c, CUOIO).length, 'scudo e armatura negli slot senza voce');
      return c;
    };

    await t.passo('slot senza voce: «Aggiungi gratis» di un altro scudo e di un\'altra armatura (B732)', async () => {
      const prima = await senzaVoce('gratis');
      const s1 = await dalCatalogo('scudo', LEGNO, 'give');
      attesaUscito('scudo uscito', prima, s1, ACCIAIO, 11);
      attesaNuovo('scudo mai posseduto', 'scudo', s1, LEGNO);
      const s2 = await dalCatalogo('armatura', BORCHIATO, 'give');
      attesaUscito('armatura uscita', s1, s2, CUOIO);
      attesaNuovo('armatura mai posseduta', 'armatura', s2, BORCHIATO);
      t.uguale('«Aggiungi gratis» non tocca le monete', rame(s2.currency), rame(prima.currency));
    });

    await t.passo('slot senza voce: «Togli» (B732)', async () => {
      const prima = await senzaVoce('togli');
      await nelloSlot('scudo', 'button.unequip-btn');
      const s1 = await t.pg();
      t.uguale('lo slot dello scudo è vuoto', s1.equippedShield ?? null, null);
      attesaUscito('scudo tolto', prima, s1, ACCIAIO, 11);
      await nelloSlot('armatura', 'button.unequip-btn');
      const s2 = await t.pg();
      t.uguale('lo slot dell\'armatura è vuoto', s2.equippedArmor ?? null, null);
      attesaUscito('armatura tolta', s1, s2, CUOIO);
    });

    await t.passo('slot senza voce: «Riponi» (C11)', async () => {
      const prima = await senzaVoce('riponi');
      await nelloSlot('scudo', 'button.stow-btn');
      const s1 = await t.pg(); // niente ricaricamento: al caricamento migrateCharacter darebbe lui un instanceId
      t.uguale('lo slot dello scudo è vuoto', s1.equippedShield ?? null, null);
      attesaUscito('scudo riposto', prima, s1, ACCIAIO, 11);
      await nelloSlot('armatura', 'button.stow-btn');
      const s2 = await t.pg();
      t.uguale('lo slot dell\'armatura è vuoto', s2.equippedArmor ?? null, null);
      attesaUscito('armatura riposta', s1, s2, CUOIO);
    });

    await t.passo('slot senza voce: «Scambia» dallo zaino', async () => {
      const zaino = [
        { id: LEGNO.id, instanceId: 'k14-legno', name: 'Wooden Shield', bulk: 1, invested: false, worn: false },
        { id: BORCHIATO.id, instanceId: 'k14-borchiato', name: 'Studded Leather Armor', bulk: 1, invested: false, worn: false },
      ];
      const prima = await senzaVoce('zaino', zaino);
      const s1 = await dalloZaino(LEGNO.nome);
      premessa(s1.equippedShield === LEGNO.id, '«Scambia» ha messo nello slot lo scudo dello zaino');
      attesaUscito('scudo uscito con «Scambia»', prima, s1, ACCIAIO, 11);
      const s2 = await dalloZaino(BORCHIATO.nome);
      premessa(s2.equippedArmor === BORCHIATO.id, '«Scambia» ha messo nello slot l\'armatura dello zaino');
      attesaUscito('armatura uscita con «Scambia»', s1, s2, CUOIO);
    });

    await t.passo('slot vuoti: «Aggiungi gratis» di scudo e armatura mai posseduti', async () => {
      await t.apri({ ...pulito, id: 'k14-inventario-mai' });
      await t.tab('Difesa', 'defense');
      const prima = await t.pg();
      premessa(!prima.equippedShield && !prima.equippedArmor && !prima.equipment.length, 'slot e zaino vuoti');
      const s1 = await dalCatalogo('scudo', ACCIAIO, 'give');
      attesaNuovo('scudo mai posseduto a slot vuoto', 'scudo', s1, ACCIAIO);
      const s2 = await dalCatalogo('armatura', CUOIO, 'give');
      attesaNuovo('armatura mai posseduta a slot vuoto', 'armatura', s2, CUOIO);
      t.uguale('«Aggiungi gratis» a slot vuoto non tocca le monete', rame(s2.currency), rame(prima.currency));
    });

    await t.passo('armature: «Compra», «Riponi», «Aggiungi gratis» e «Togli»', async () => {
      await t.apri({ ...pulito, id: 'k14-inventario-armature' });
      await t.tab('Difesa', 'defense');
      const vuoto = await t.pg();
      const s1 = await dalCatalogo('armatura', CUOIO, 'buy');
      attesaAcquisto(t, vuoto, s1, CUOIO.prezzo);
      const s2 = await dalCatalogo('armatura', BORCHIATO, 'buy');
      attesaAcquisto(t, s1, s2, BORCHIATO.prezzo);
      attesaUscito('armatura che esce con «Compra»', s1, s2, CUOIO);
      const s3 = await dalCatalogo('armatura', BORCHIATO, 'buy');
      attesaAcquisto(t, s2, s3, BORCHIATO.prezzo);
      t.uguale('«Compra» di un\'armatura già indossata aggiunge una copia (B731)', diId(s3, BORCHIATO).length, 2);
      await nelloSlot('armatura', 'button.stow-btn');
      const s4 = await t.pg();
      attesaUscito('armatura riposta con la voce', s3, s4, BORCHIATO);
      const s5 = await dalCatalogo('armatura', BORCHIATO, 'give');
      t.uguale('«Aggiungi gratis» di un\'armatura posseduta non crea voci', s5.equipment.length, s4.equipment.length);
      t.uguale('«Aggiungi gratis» di un\'armatura posseduta non tocca le monete', rame(s5.currency), rame(s4.currency));
      await nelloSlot('armatura', 'button.unequip-btn');
      const s6 = await t.pg();
      attesaUscito('armatura tolta con la voce', s5, s6, BORCHIATO);
      t.uguale('«Togli» non tocca il numero delle voci', s6.equipment.length, s5.equipment.length);
    });

    await t.passo('scudo con la voce: «Togli» tiene i suoi PF', async () => {
      await t.apri({ ...pulito, id: 'k14-inventario-togli-voce' });
      await t.tab('Difesa', 'defense');
      const s1 = await dalCatalogo('scudo', ACCIAIO, 'buy');
      await t.clic('button.hp-btn.damage', /−5/);
      const ferito = await t.pg();
      premessa(ferito.shieldState?.currentHp === 15, 'lo scudo comprato è a 15 PF');
      await nelloSlot('scudo', 'button.unequip-btn');
      const s2 = await t.pg();
      attesaUscito('scudo tolto con la voce', s1, s2, ACCIAIO, 15);
    });

    await t.passo('barriera di Luce Solida attiva e danneggiata, scambiata con uno scudo vero (B732)', async () => {
      const bracciale = { ...t.fixture('A-guerriero-hardlight-buckler-L6.json'), id: 'k14-inventario-barriera' };
      await t.apri(bracciale);
      const prima = await t.pg();
      const braccialeDi = (c) => c.equipment.find((e) => e.hardlight);
      const oggettiBarriera = (c) => c.equipment.filter((e) => BARRIERA.test(String(e.id)) || e.temporaryOf);
      premessa(prima.equippedShield === LEGNO.id && prima.shieldState?.currentHp === 7 && braccialeDi(prima)?.hardlight?.hp === 19, 'Scudo di Legno a 7 PF e bracciale a 19');
      const attiva = async () => {
        await t.tab('Equipaggiamento', 'gear');
        await page.locator('.gear-name').filter({ hasText: /Brocchiere di Luce Solida|Hardlight Buckler/ }).filter({ visible: true }).first().click(T);
        await t.aspetta(600);
        await t.clic('.hardlight-barrier button.btn-primary');
        await t.clic('.modal-overlay button.modal-close, .modal-overlay button[aria-label="Chiudi"]'); // il dettaglio resta aperto
        return t.pg();
      };
      const su = await attiva();
      premessa(BARRIERA.test(String(su.equippedShield)) && su.shieldState?.currentHp === 19, 'la barriera è nello slot a 19 PF');
      await t.tab('Difesa', 'defense');
      await t.clic('button.hp-btn.damage', /−5/);
      premessa((await t.pg()).shieldState?.currentHp === 14, 'la barriera è a 14 PF');
      const dopo = await dalloZaino(LEGNO.nome);
      premessa(dopo.equippedShield === LEGNO.id, '«Scambia» ha rimesso lo scudo di legno');
      t.attesa('la barriera non diventa un oggetto', oggettiBarriera(dopo).map((e) => `${e.name} (${e.id})`));
      t.uguale('lo zaino ha le voci di prima, non una di più', dopo.equipment.length, prima.equipment.length);
      t.uguale('i PF della barriera restano sul bracciale', braccialeDi(dopo)?.hardlight?.hp, 14);
      t.uguale('lo scudo di legno torna con i suoi PF', dopo.shieldState?.currentHp, 7);
      const ancora = await attiva();
      t.uguale('riattivata, la barriera ha i PF di prima: non si ripara', ancora.shieldState?.currentHp, 14);
      attesaUscito('scudo di legno uscito per la barriera', dopo, ancora, LEGNO, 7);
    });
  },
};
