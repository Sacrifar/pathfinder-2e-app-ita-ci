// @vitest-environment happy-dom
/**
 * Incastri fra lo zaino (pile di contenitori divise in copie) e i contenuti personalizzati (scheda aperta senza una definizione, che sul disco
 * tiene la copia intera e fissa solo gli id). Sulla scheda vera; di finto c'è solo la rete.
 */
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getGear, getShields } from '../data';
import { rete } from '../services/firestoreFintoTestUtils';
import type { Character, EquippedItem } from '../types/character';
import { flushCharacterStorage } from '../utils/characterStorage';
import { sanitizeCustomMaterial, upsertCustomMaterial } from '../utils/customMaterials';
import { CUSTOM_PACK_STORAGE_KEY, sanitizeCustomFeat, upsertCustomDefinition } from '../utils/customPack';
import { itemKey } from '../utils/equipmentInstance';
import { buildGearEquipmentItem } from '../utils/sheetCharacterActions';
import { preparaPacchetto, pulisciPacchetto } from './pacchettoTestUtils';
import {
    CODICE, apriScheda, assesta, chiudiPagina, conTesto, entraInSessione, guerriero, monete, premi, pulsante, riapri, salvato, scheda, scrivi, siede, tutti, uno,
} from './schedaVeraTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const oggetto = (name: string) => buildGearEquipmentItem(getGear().find(g => g.name === name)!);
/** Come lo salvava una versione vecchia: nessun id di copia, la pila in una voce sola. */
const vecchio = (name: string, extra: Partial<EquippedItem> = {}) => ({ ...oggetto(name), instanceId: undefined, isContainer: undefined, ...extra });
const chiavi = () => salvato().equipment.map(itemKey);
const capienze = () => tutti('.container-capacity').map(e => e.textContent);
const sulDisco = (): Character => { flushCharacterStorage(); return JSON.parse(localStorage.getItem('pf2e-characters')!)[0]; };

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
async function avvisoPacchetto() {
    await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: CUSTOM_PACK_STORAGE_KEY })); });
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
    // Senza la definizione sul disco resta la copia intera: una pila sola, con l'id già fissato.
    expect(sulDisco().equipment).toHaveLength(manca ? 3 : 5);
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
        await avvisoPacchetto();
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
    await avvisoPacchetto();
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
