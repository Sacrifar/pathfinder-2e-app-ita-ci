// @vitest-environment happy-dom
/**
 * Incastri fra lo zaino (pile di contenitori divise in copie) e i contenuti personalizzati (scheda aperta senza una definizione, che sul disco
 * conserva i numeri della copia completa). Sulla scheda vera; di finto c'è solo la rete.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as fc from 'fast-check';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getArmor, getGear, getShields, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { IKON } from '../utils/exemplarImmanence';
import { rete } from '../services/firestoreFintoTestUtils';
import type { Character, EquippedItem } from '../types/character';
import { CHARACTERS_STORAGE_KEY, flushCharacterStorage, getSuccessfulSaveCount } from '../utils/characterStorage';
import { receiveSessionGift } from '../services/sessionGiftDelivery';
import { LanguageProvider } from '../hooks/useLanguage';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import CharacterSheetPage from './CharacterSheetPage';
import { sanitizeCustomMaterial, upsertCustomMaterial } from '../utils/customMaterials';
import { CUSTOM_PACK_STORAGE_KEY, sanitizeCustomFeat, upsertCustomDefinition } from '../utils/customPack';
import { itemKey } from '../utils/equipmentInstance';
import { buildGearEquipmentItem } from '../utils/sheetCharacterActions';
import { preparaPacchetto, pulisciPacchetto } from './pacchettoTestUtils';
import {
    CODICE, IO, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, pulsante, riapri, salvato, scheda, scrivi, siede, tutti, uno,
} from './schedaVeraTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const oggetto = (name: string) => buildGearEquipmentItem(getGear().find(g => g.name === name)!);
/** Come lo salvava una versione vecchia: nessun id di copia, la pila in una voce sola. */
const vecchio = (name: string, extra: Partial<EquippedItem> = {}) => ({ ...oggetto(name), instanceId: undefined, isContainer: undefined, ...extra });
const chiavi = () => salvato().equipment.map(itemKey);
const capienze = () => tutti('.container-capacity').map(e => e.textContent);
const sulDisco = (): Character => { flushCharacterStorage(); return JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY)!)[0]; };

/** Un talento del pacchetto che il personaggio usa; tolto il pacchetto, la scheda si apre senza la definizione. */
function talento(manca: boolean) {
    upsertCustomDefinition('feats', sanitizeCustomFeat({ id: 'custom:eco', name: 'Eco', effects: [] })!);
    const pacchetto = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    if (manca) togliPacchetto();
    return { feats: [{ featId: 'custom:eco', level: 1, source: 'bonus' as const }], pacchetto };
}
function togliPacchetto() {
    localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
    pulisciPacchetto();
}
async function avvisoArchivio(key = CUSTOM_PACK_STORAGE_KEY) {
    await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key })); });
    await assesta();
}
/** Sceglie la posizione di un oggetto dal suo dettaglio. */
async function riponi(nome: string, chiave: string) {
    await premi(conTesto('.gear-item', nome));
    await scrivi(uno<HTMLSelectElement>('.item-carry-position select'), 'container:' + chiave);
    await assesta();
}

/** Un tasto alla volta, dal campo vuoto: il campo tiene quello che si sta scrivendo. */
async function digita(selettore: string, testo: string) {
    await scrivi(uno<HTMLInputElement>(selettore), '');
    for (const tasto of testo) await scrivi(uno<HTMLInputElement>(selettore), uno<HTMLInputElement>(selettore).value + tasto);
}

it.each([false, true])('pila vecchia di Sacchi, definizione mancante = %s: copie con id diversi e contenuto al suo posto dopo due riaperture', async manca => {
    const { feats, pacchetto } = talento(manca);
    const sacchi = vecchio('Sack', { quantity: 3 });
    await apriScheda(guerriero({ feats, equipment: [sacchi, vecchio('Rope', { containerId: sacchi.id }), vecchio('Torch')] }));
    // Anche senza la definizione la migrazione dell'inventario è completa sul disco.
    expect(sulDisco().equipment).toHaveLength(5);
    expect(sulDisco().equipment.every(e => e.instanceId)).toBe(true);
    const prima = sulDisco().equipment[0].instanceId!;
    await scheda('gear');
    expect(capienze()).toEqual(['L/8', '0/8', '0/8']);

    await premi('.gear-sell-toggle');
    const copie = [...uno<HTMLSelectElement>('.gear-sell-add select').options].filter(o => o.textContent?.includes('Sacco')).map(o => o.value);
    expect(new Set(copie).size).toBe(3);
    expect(copie[0]).toBe(prima);
    await riponi('Torcia', copie[2]);
    expect(capienze()).toEqual(['L/8', '0/8', 'L/8']);
    const dopo = chiavi();
    expect(new Set(dopo).size).toBe(5);

    for (let giro = 0; giro < 2; giro++) {
        await riapri();
        await scheda('gear');
        expect(chiavi()).toEqual(dopo);
        expect(capienze()).toEqual(['L/8', '0/8', 'L/8']);
    }
    if (manca) {
        localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pacchetto);
        await avvisoArchivio();
        expect(chiavi()).toEqual(dopo);
        expect(capienze()).toEqual(['L/8', '0/8', 'L/8']);
    }
});

for (const manca of [false, true]) for (const persa of [false, true]) {
    it(`cassa comune da una pila vecchia di Zaini, definizione mancante = ${manca}, conferma persa e ricarica = ${persa}`, async () => {
        const { feats } = talento(manca);
        const zaini = vecchio('Backpack', { quantity: 3 });
        const pg = guerriero({ feats, equipment: [zaini, vecchio('Rope', { containerId: zaini.id })] });
        entraInSessione(pg);
        siede('kyra', 'Kyra');
        await apriScheda(pg);
        await scheda('gear');
        await premi('.gear-sell-toggle');
        const select = uno<HTMLSelectElement>('.gear-sell-add select');
        const copie = [...select.options].filter(o => o.textContent?.includes('Zaino')).map(o => o.value);
        expect(copie).toHaveLength(3);
        await scrivi(select, copie[1]);
        await premi('.gear-sell-add button');
        await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune')));
        if (persa) rete.guasta('transazione', 'senza-rete');
        await premi(pulsante('Vendi', uno('.gear-sell-section')));
        if (persa) {
            await riapri();
            await scheda('gear');
            await premi('.gear-sell-toggle');
            await premi(pulsante('Riprova', uno('.gear-sell-section')));
        }
        await riapri();
        await scheda('gear');
        // Mezzo ma di Zaino in due: 2 mr a Kyra e 3 a me.
        expect(rete.raccolta(`gmSessions/${CODICE}/members/kyra/gifts`).map(d => d.dati.copper)).toEqual([2]);
        expect(monete()).toBe(3);
        expect(salvato().pendingSale).toBeUndefined();
        expect(chiavi().slice(0, 2)).toEqual([copie[0], copie[2]]);
        expect(capienze()).toHaveLength(2);
        expect(capienze()[0]).toMatch(/^L\//);
    });
}

const quoteKyra = () => rete.raccolta(`gmSessions/${CODICE}/members/kyra/gifts`).map(d => d.dati.copper);
async function riprova() {
    await riapri();
    await scheda('gear');
    await premi('.gear-sell-toggle');
    await premi(pulsante('Riprova', uno('.gear-sell-section')));
    await riapri();
    await scheda('gear');
}

async function vendiCopie(indici: number[]) {
    await premi('.gear-sell-toggle');
    const select = uno<HTMLSelectElement>('.gear-sell-add select');
    const copie = [...select.options].filter(o => o.textContent?.includes('Zaino')).map(o => o.value);
    for (const i of indici) {
        await scrivi(select, copie[i]);
        await premi('.gear-sell-add button');
    }
    await premi(uno('input', conTesto('.gear-sell-radio', 'Cassa comune')));
    rete.guasta('transazione', 'scrive-e-tace');
    await premi(pulsante('Vendi', uno('.gear-sell-section')));
    expect(quoteKyra()).toEqual([Math.floor(5 * indici.length / 2)]);
    return copie;
}

for (const indici of [[0], [0, 2], [0, 1, 2]]) {
    it(`B1052 conferma persa, Riprova toglie solo gli Zaini ${indici}`, async () => {
        const { feats } = talento(true);
        const pila = vecchio('Backpack', { quantity: 3 });
        const pg = guerriero({ feats, equipment: [pila, vecchio('Rope', { containerId: pila.id })] });
        entraInSessione(pg);
        siede('kyra', 'Kyra');
        await apriScheda(pg);
        await scheda('gear');
        const copie = await vendiCopie(indici);
        await riprova();
        expect.soft(chiavi().slice(0, -1)).toEqual(copie.filter((_, i) => !indici.includes(i)));
        expect.soft(sulDisco().equipment.at(-1)?.containerId).toBeUndefined();
        expect(capienze()).toHaveLength(3 - indici.length);
        expect(quoteKyra()).toEqual([Math.floor(5 * indici.length / 2)]);
        expect(monete()).toBe(Math.ceil(5 * indici.length / 2));
        expect(sulDisco().pendingSale).toBeUndefined();
    });
}

function inSospeso(key: string, quantity: number) {
    const totalCp = quantity * 5;
    return {
        code: CODICE, fromUid: IO, fromName: 'Valeros', saleId: 'vendita-prima',
        lines: [{ key, label: 'Zaino', quantity }], totalCp, sellerCp: Math.ceil(totalCp / 2),
        shares: [{ uid: 'kyra', name: 'Kyra', copper: Math.floor(totalCp / 2) }],
    };
}

it.each(['Champion', 'Exemplar', 'Inventor'])('B1065 %s conserva il legame con la seconda spada dopo aver impugnato la prima', async classe => {
    const { feats } = talento(true);
    const { id, name } = getWeapons().find(w => w.name === 'Longsword')!;
    const spada = { id, name, bulk: 1, quantity: 1 };
    const pg = guerriero({ feats, classId: getClassIdByName(classe), level: 9 });
    pg.equipment = [spada, { ...spada, wielded: { hands: 1 } }];
    if (classe === 'Champion') pg.championData = { blessingSelections: ['blessed-armament'], blessedArmament: { itemId: id, rune: 'grievous' } };
    if (classe === 'Exemplar') pg.exemplarIkons = { selectedIkons: [IKON.barrow], weaponItems: { [IKON.barrow]: id } };
    if (classe === 'Inventor') pg.inventorWeaponChoices = { armorBoostWeapon: name, offensiveBoost: 'fire' };
    const legame = (c: Character) => c.championData?.blessedArmament?.itemId ?? c.exemplarIkons?.weaponItems?.[IKON.barrow]
        ?? c.inventorWeaponChoices?.armorBoostWeapon;
    await apriScheda(pg);
    const seconda = sulDisco().equipment[1].instanceId!;
    expect(seconda).toBeTruthy();
    expect.soft(legame(sulDisco())).toBe(seconda);
    await scheda('gear');
    await premi(conTesto('.gear-item', "Spada d'Arme"));
    await premi('.modal-actions-gear .restore-btn');
    await riapri();
    expect(sulDisco().equipment[0].wielded).toBeTruthy();
    expect(legame(sulDisco())).toBe(seconda);
});

it.each([false, true])('B1065 Difesa e arma designata fissate già alla prima scrittura senza definizione, scelte a chiavi numeriche = %s', async vecchie => {
    const { feats } = talento(true);
    const pg = guerriero({ feats, level: 5 });
    const armor = getArmor().find(a => a.name === 'Leather Armor')!;
    const shield = getShields().find(s => s.name === 'Steel Shield')!;
    const sword = getWeapons().find(w => w.name === 'Longsword')!;
    pg.equipment = [armor, shield, sword, sword].map(({ id, name, bulk }) => ({ id, name, bulk }));
    pg.equippedArmor = armor.id;
    pg.equippedShield = shield.id;
    const choices = vecchie ? { 0: 'longsword' } as unknown as string[] : ['longsword'];
    pg.feats.push({ featId: 'signature-weapon', source: 'bonus', level: 5, choices, choiceMap: { weapon: 'longsword' } });
    await apriScheda(pg);
    const c = sulDisco();
    const [armatura, scudo, prima] = c.equipment.map(itemKey);
    expect.soft(c.equippedArmorInstanceId).toBe(armatura);
    expect.soft(c.equippedShieldInstanceId).toBe(scudo);
    expect(c.feats.at(-1)).toMatchObject({ choices: [prima], choiceMap: { weapon: prima } });
});

it('B1063 Riprova vende l’ultimo Zaino della pila intera e lascia la Corda nel primo', async () => {
    const pila = vecchio('Backpack', { instanceId: 'pila', quantity: 3 });
    const pg = guerriero({ equipment: [pila, vecchio('Rope', { containerId: 'pila' })], pendingSale: inSospeso('pila', 1) });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    await apriScheda(pg);
    await riprova();
    expect.soft(chiavi().slice(0, 2)).toEqual(['pila', 'copy-2-pila']);
    expect.soft(sulDisco().equipment.at(-1)?.containerId).toBe('pila');
    expect(capienze()[0]).toMatch(/^L\//);
    expect(quoteKyra()).toEqual([2]);
    expect(monete()).toBe(3);
});

it('B1064 Riprova vende due Corde dalla pila senza id e conserva l’altro acquisto', async () => {
    const { feats } = talento(true);
    const pila = vecchio('Rope', { quantity: 3 });
    const pendingSale = inSospeso(pila.id, 2);
    pendingSale.lines[0].label = 'Corda';
    const pg = guerriero({ feats, equipment: [vecchio('Rope', { instanceId: 'altro', quantity: 1 }), pila], pendingSale });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    await apriScheda(pg);
    const prima = chiavi();
    await riprova();
    expect.soft(chiavi()).toEqual(prima);
    expect(sulDisco().equipment.map(e => e.quantity)).toEqual([1, 1]);
    expect(quoteKyra()).toEqual([5]);
    expect(monete()).toBe(5);
});

it('B1053 una modifica fra apertura e Riprova conserva la vendita di tre su cinque', async () => {
    const { feats } = talento(true);
    const pila = vecchio('Backpack', { quantity: 5 });
    const pg = guerriero({ feats, equipment: [pila, vecchio('Torch')], pendingSale: inSospeso(pila.id, 3) });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    await apriScheda(pg);
    await scheda('gear');
    await premi('.quantity-btn.plus', conTesto('.gear-item', 'Torcia'));
    const prima = sulDisco();
    expect.soft(prima.pendingSale?.lines.map(l => l.key)).toEqual(prima.equipment.slice(2, 5).map(itemKey));
    await riprova();
    expect(capienze()).toHaveLength(2);
    expect(chiavi()).toEqual([0, 1, 5].map(i => itemKey(prima.equipment[i])));
    expect(sulDisco().equipment.at(-1)?.quantity).toBe(2);
    expect(quoteKyra()).toEqual([7]);
    expect(monete()).toBe(8);
});

it('B1052 due righe già salvate sull’ultima copia recuperano la prima senza vendere quella di mezzo', async () => {
    const { feats } = talento(true);
    const pila = vecchio('Backpack', { instanceId: 'originale', quantity: 3 });
    const sale = inSospeso('copy-3-originale', 2);
    sale.lines = [1, 1].map(quantity => ({ ...sale.lines[0], quantity }));
    const pg = guerriero({ feats, equipment: [pila], pendingSale: sale });
    entraInSessione(pg);
    siede('kyra', 'Kyra');
    await apriScheda(pg);
    expect.soft(new Set(sulDisco().pendingSale?.lines.map(l => l.key)).size).toBe(2);
    await riprova();
    expect(chiavi()).toEqual(['copy-2-originale']);
    expect(quoteKyra()).toEqual([5]);
    expect(monete()).toBe(5);
});

for (const ricevuto of [false, true]) {
    it(`B1053 una vendita adottata si fissa al primo dono, già ricevuto = ${ricevuto}`, async () => {
        const { feats } = talento(true);
        const base = guerriero();
        entraInSessione(base);
        siede('kyra', 'Kyra');
        await apriScheda(base);
        const pila = vecchio('Backpack', { quantity: 5 });
        const pg = { ...sulDisco(), feats, equipment: [pila], pendingSale: inSospeso(pila.id, 3),
            receivedSessionGiftIds: ricevuto ? ['dono'] : [], hitPoints: { ...base.hitPoints, max: 40, current: 37 } };
        const scritture = getSuccessfulSaveCount();
        localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([pg]));
        await avvisoArchivio(CHARACTERS_STORAGE_KEY);
        await scheda('gear');
        expect(capienze()).toHaveLength(5);
        expect(getSuccessfulSaveCount()).toBe(scritture);
        await act(async () => { receiveSessionGift(base.id, { id: 'dono', fromName: 'GM', copper: 4 }); });
        const salvata = sulDisco();
        expect(salvata.equipment).toHaveLength(5);
        expect(salvata.pendingSale?.lines.map(l => l.key)).toEqual(salvata.equipment.slice(2).map(itemKey));
        expect(salvata.hitPoints).toEqual(pg.hitPoints);
        await riprova();
        expect(capienze()).toHaveLength(2);
        expect(monete()).toBe(ricevuto ? 8 : 12);
        expect(quoteKyra()).toEqual([7]);
    });
}

const sequenza = fc.record({
    vendute: fc.array(fc.boolean(), { minLength: 2, maxLength: 5 }),
    gesti: fc.shuffledSubarray(['torcia', 'dono', 'ricarica', 'torna', 'manca'], { minLength: 5 }),
});

for (const seed of [1052, 1053, 1054, 1055]) {
    it(`B1052 due finestre, vendita con conferma persa, doni e cambio del pacchetto, seme ${seed}`, async () => {
        const [{ vendute, gesti }] = await fc.sample(sequenza, { seed, numRuns: 1 });
        const conId = seed % 2 === 1;
        const indici = vendute.flatMap((vendi, i) => vendi || i === 0 ? [i] : []);
        const { feats, pacchetto } = talento(true);
        const pila = vecchio('Backpack', { instanceId: conId ? 'vecchio' : undefined, quantity: vendute.length });
        const torcia = vecchio('Torch');
        const sacco = vecchio('Sack', { quantity: 2 });
        const base = guerriero();
        entraInSessione(base);
        siede('kyra', 'Kyra');
        await apriScheda(base);
        const pagina = document.body.appendChild(document.createElement('div'));
        const altra = createRoot(pagina);
        let copie: string[];
        try {
            await act(async () => altra.render(
                <MemoryRouter initialEntries={['/sheet/' + base.id]}><LanguageProvider><DiceRollerProvider>
                    <Routes><Route path="/sheet/:id" element={<CharacterSheetPage />} /></Routes>
                </DiceRollerProvider></LanguageProvider></MemoryRouter>,
            ));
            await assesta();
            const pg = { ...sulDisco(), feats, equipment: [pila, torcia] };
            const scritture = getSuccessfulSaveCount();
            localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify([pg]));
            await avvisoArchivio(CHARACTERS_STORAGE_KEY);
            await premi('[data-testid="tab-gear"]', pagina);
            await premi('.gear-sell-toggle', pagina);
            const viste = tutti<HTMLOptionElement>('.gear-sell-add option', pagina).filter(o => o.textContent?.includes('Zaino')).map(o => o.value);
            expect(viste).toHaveLength(vendute.length);
            await avvisoArchivio(CHARACTERS_STORAGE_KEY);
            expect(getSuccessfulSaveCount()).toBe(scritture);
            await scheda('gear');
            copie = await vendiCopie(indici);
            expect(copie).toEqual(viste);
            await avvisoArchivio(CHARACTERS_STORAGE_KEY);
            expect(uno('.gear-sell-message', pagina).textContent).toContain('Kyra');
        } finally {
            await act(async () => altra.unmount());
            pagina.remove();
        }
        let torce = 1;
        let doni = 0;
        const attese = indici.map(i => copie[i]);
        const verifica = (chiusa: boolean) => {
            const pg = sulDisco();
            const zaini = pg.equipment.filter(e => e.id === pila.id);
            expect(zaini.map(itemKey)).toEqual(copie.filter(k => !chiusa || !attese.includes(k)));
            expect(pg.equipment.filter(e => e.id === sacco.id)).toHaveLength(doni);
            expect(pg.equipment.find(e => e.id === torcia.id)?.quantity).toBe(torce);
            expect(pg.equipment.reduce((sum, e) => sum + (e.quantity ?? 1), 0)).toBe(zaini.length + doni + torce);
            expect(new Set(pg.equipment.map(itemKey)).size).toBe(pg.equipment.length);
            expect(pg.pendingSale?.lines.map(l => l.key)).toEqual(chiusa ? undefined : attese);
            expect(monete()).toBe((chiusa ? Math.ceil(indici.length * 5 / 2) : 0) + doni);
            expect(quoteKyra()).toEqual([Math.floor(indici.length * 5 / 2)]);
        };
        verifica(false);
        for (const gesto of gesti) {
            if (gesto === 'torcia') {
                await premi('.quantity-btn.plus', conTesto('.gear-item', 'Torcia'));
                torce++;
            } else if (gesto === 'ricarica') {
                await riapri();
                await scheda('gear');
            } else if (gesto === 'dono') {
                doni = 2;
                await act(async () => {
                    for (let i = 0; i < 2; i++) {
                        receiveSessionGift(base.id, { id: 'sacchi', fromName: 'GM', item: sacco });
                        receiveSessionGift(base.id, { id: 'rame', fromName: 'GM', copper: doni });
                    }
                });
            } else {
                if (gesto === 'torna') localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pacchetto);
                else localStorage.removeItem(CUSTOM_PACK_STORAGE_KEY);
                await avvisoArchivio();
            }
            verifica(false);
        }
        await riprova();
        verifica(true);
    }, 30000);
}

for (const tipo of ['armatura', 'scudo']) for (const gesto of ['trascina', 'riponi', 'togli', 'vendita', '−', 'elimina contenitore']) {
    it(`B1054 ${tipo} senza definizione, ${gesto} libera la Difesa anche alla riapertura`, async () => {
        const armor = tipo === 'armatura';
        const id = 'custom:' + tipo;
        const baule = oggetto('Chest');
        const entry = { id, name: 'Prova', bulk: 1, instanceId: 'uso', quantity: 1, worn: gesto === 'togli', isContainer: gesto === 'elimina contenitore' };
        const pg = guerriero({
            equipment: [baule, entry],
            ...(armor ? { equippedArmor: id, equippedArmorInstanceId: 'uso' }
                : { equippedShield: id, equippedShieldInstanceId: 'uso', shieldState: { currentHp: 13, raised: false } }),
            pendingSale: gesto === 'vendita' ? { ...inSospeso('uso', 1), lines: [{ key: 'uso', label: entry.name, quantity: 1 }] } : undefined,
        });
        entraInSessione(pg);
        siede('kyra', 'Kyra');
        await apriScheda(pg);
        await scheda('defense');
        expect(uno('.equipped-item').textContent).toContain('Definizione mancante');
        if (gesto === 'togli') await premi('.unequip-btn');
        await scheda('gear');
        if (gesto === 'vendita') await riprova();
        if (gesto === 'elimina contenitore') await premi('.container-delete-btn', conTesto('.container-section', 'Prova'));
        if (gesto === '−') await premi('.quantity-btn.minus', conTesto('.gear-item', 'Prova'));
        if (gesto === 'riponi') await scrivi(uno('select', conTesto('.gear-item', 'Prova')), 'container:' + baule.instanceId);
        if (gesto === 'trascina') {
            const dataTransfer = new DataTransfer();
            const drag = (type: string) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer });
            act(() => { conTesto('.gear-item', 'Prova').dispatchEvent(drag('dragstart')); });
            act(() => { uno('.container-info').dispatchEvent(drag('drop')); });
        }
        for (let giro = 0; giro < 2; giro++) {
            const stato = sulDisco();
            expect.soft(armor ? stato.equippedArmor : stato.equippedShield).toBeFalsy();
            expect.soft(armor ? stato.equippedArmorInstanceId : stato.equippedShieldInstanceId).toBeUndefined();
            expect.soft(stato.shieldState).toBeUndefined();
            if (gesto === 'vendita' || gesto === '−' || gesto === 'elimina contenitore') expect(chiavi()).toEqual([baule.instanceId]);
            else {
                expect.soft(stato.equipment[1].worn).toBeFalsy();
                if (!armor) expect(stato.equipment[1].customization).toMatchObject({ currentHP: 13 });
                if (gesto === 'togli') expect.soft(uno('[id$="-ready"]').textContent).toContain('Prova');
                else {
                    expect.soft(capienze()).toEqual(['1/8']);
                    expect.soft(stato.equipment[1].containerId).toBe(baule.instanceId);
                }
            }
            await scheda('defense');
            expect.soft(tutti('.equipped-item')).toHaveLength(0);
            if (!giro) { await riapri(); await scheda('gear'); }
        }
    });
}

it('scudo senza il suo materiale: dal Baule in Difesa e di nuovo nel Baule tiene i suoi 55 PF', async () => {
    const { id, name } = getShields().find(s => s.name === 'Steel Shield')!;
    upsertCustomMaterial(sanitizeCustomMaterial({ id: 'custom:lega', name: 'Lega', grades: { low: { hardness: 10, hp: 60 } } })!);
    const pacchetto = localStorage.getItem(CUSTOM_PACK_STORAGE_KEY)!;
    const baule = oggetto('Chest');
    togliPacchetto();
    await apriScheda(guerriero({ equipment: [baule, { id, name, bulk: 1, quantity: 1, instanceId: 's', containerId: baule.instanceId,
        customization: { material: 'custom:lega', materialGrade: 'low', currentHP: 55 } }] }));
    const pf = () => (salvato().equipment.find(e => e.instanceId === 's')!.customization as { currentHP?: number }).currentHP;
    const inDifesa = async () => { await scheda('defense'); const testo = uno('.shield-hp-header').textContent; await scheda('gear'); return testo; };
    const imbraccia = async () => {
        if (!tutti('.container-contents .gear-item').length) await premi('.container-info');
        await premi('.container-contents .gear-item');
        await premi('.modal-actions-gear .restore-btn');
    };
    await scheda('gear');
    for (let giro = 0; giro < 2; giro++) {
        await imbraccia();
        expect(salvato()).toMatchObject({ equippedShield: id, equippedShieldInstanceId: 's', shieldState: { currentHp: 55 } });
        expect(await inDifesa()).toContain('55/');
        await riapri();
        await scheda('gear');
        expect(await inDifesa()).toContain('55/');
        await premi(uno('[id$="-worn"] .gear-item'));
        await scrivi(uno<HTMLSelectElement>('.item-carry-position select'), 'container:' + baule.instanceId);
        await riapri();
        await scheda('gear');
        expect(salvato().equippedShield).toBeUndefined();
        expect(salvato().equipment[1].containerId).toBe(baule.instanceId);
        expect(pf()).toBe(55);
    }
    localStorage.setItem(CUSTOM_PACK_STORAGE_KEY, pacchetto);
    await avvisoArchivio();
    await imbraccia();
    expect(await inDifesa()).toContain('55/60');
});

it('dodici Borse personalizzate scritte un tasto alla volta: si paga il totale mostrato e ogni copia si rivende al suo prezzo', async () => {
    await apriScheda(guerriero({ currency: { pp: 0, gp: 5, sp: 0, cp: 0 } }));
    await scheda('gear');
    await premi('.gear-panel .header-btn');
    await premi('.custom-item-create-btn');
    await digita('#custom-item-name', 'Borsa');
    await digita('#custom-item-price', '0,25');
    await digita('#custom-item-qty', '12');
    expect(uno('.custom-item-modal output').textContent).toContain('3 mo');
    await premi('#custom-item-container');
    await premi('#custom-item-pay');
    await premi('.custom-item-modal .modal-footer .btn-primary');
    expect(monete()).toBe(200);
    expect(salvato().equipment.map(e => [e.quantity, e.custom?.priceGp])).toEqual(Array.from({ length: 12 }, () => [1, 0.25]));
    expect(new Set(chiavi()).size).toBe(12);
    await premi('.gear-sell-toggle');
    await scrivi(uno<HTMLSelectElement>('.gear-sell-add select'), chiavi()[4]);
    await premi('.gear-sell-add button');
    await scrivi(uno<HTMLSelectElement>('.gear-sell-line-controls select'), 'full');
    await premi(pulsante('Vendi', uno('.gear-sell-section')));
    expect(monete()).toBe(225);
    expect(salvato().equipment).toHaveLength(11);
});
