// @vitest-environment happy-dom
/**
 * Scudo, armatura, resistenze e immunita' con i pulsanti della scheda Difesa (zona 3b, voce 15), rileggendo la CA scritta in alto.
 *
 * Gli attesi vengono dalle regole (Player Core). Guerriero di 1° livello, For +4, Des +1: CA senza armatura 10 + 1 + 3 = 14. Corsaletto (Breastplate)
 * 8 mo, +4 alla CA, limite di Destrezza +1: CA 18. Scudo d'acciaio 2 mo, Durezza 5, 20 PF, Soglia di Rottura 10, +2 alla CA quando e' alzato;
 * rotto non si puo' alzare. Il background Segnato dall'Energia da' una resistenza pari a meta' del livello, minimo 1.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getBackgrounds, getShields } from '../data/pf2e-loader';
import type { Character, EquippedItem } from '../types/character';
import { apriScheda, chiudiPagina, guerriero, monete, premi, preparaPagina, pulsante, riapri, scheda, scrivi, testoPagina, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const pulito = (nodo: HTMLElement) => nodo.textContent!.replace(/\s+/g, ' ').trim();
const ca = () => pulito(uno('.survival-ac .ac-value'));
const posto = (quale: 'armatura' | 'scudo') => tutti('.equipment-slot')[quale === 'armatura' ? 0 : 1];
const nome = (quale: 'armatura' | 'scudo') => pulito(uno('.item-name', posto(quale)));

async function apri(extra: Partial<Character> = {}) {
    await apriScheda(guerriero(extra));
    await scheda('defense');
}
async function ricarica() {
    await riapri();
    await scheda('defense');
}
async function borsa() {
    await scheda('gear');
    const totale = monete();
    await scheda('defense');
    return totale;
}
/** Sceglie un oggetto nel negozio aperto dal posto vuoto. */
async function scegli(quale: 'armatura' | 'scudo', oggetto: string) {
    await premi('.equip-btn', posto(quale));
    await scrivi(uno<HTMLInputElement>('.equipment-browser-modal .search-bar input'), oggetto);
    await premi(tutti('.equipment-list-item').find(r => pulito(uno('.equipment-item-name', r)) === oggetto)!);
}

function conScudo(): Partial<Character> {
    const { id, name, bulk } = getShields().find(s => s.name === 'Steel Shield')!;
    return {
        equipment: [{ id, name, bulk, quantity: 1, instanceId: 'scudo' } as EquippedItem], equippedShield: id, equippedShieldInstanceId: 'scudo',
        shieldState: { raised: false, currentHp: 20 },
    };
}
const SCUDO = { alza: '.raise-shield-btn', meno1: '.hp-btn.damage', piu5: '.hp-btn.repair', pieno: '.hp-btn.repair.full' };
const pfScudo = () => pulito(uno('.shield-hp-header')).match(/\d+\/\d+/)![0];
const meno5 = () => premi(tutti('.hp-btn.damage')[1]);
const statoScudo = () => ({ ca: ca(), pf: pfScudo(), scritta: tutti('.status-badge', posto('scudo')).map(pulito).join(), alzabile: !uno<HTMLButtonElement>(SCUDO.alza).disabled });

describe('Scudo', () => {
    it('alzato dà +2 alla CA anche dopo la ricarica, abbassato la toglie', async () => {
        await apri(conScudo());
        expect(ca(), 'in mano ma abbassato').toBe('14');
        await premi(SCUDO.alza);
        expect(ca()).toBe('16');
        expect(pulito(uno(SCUDO.alza))).toBe('Scudo alzato (+2 CA)');
        await ricarica();
        expect(ca()).toBe('16');
        await premi(SCUDO.alza);
        expect(ca()).toBe('14');
    });

    it('alla Soglia di Rottura si rompe: si abbassa, non si alza più, e riparato si può rialzare', async () => {
        await apri(conScudo());
        expect(pulito(uno('.broken-threshold'))).toContain('10');
        await premi(SCUDO.alza);
        await meno5();
        for (let i = 0; i < 4; i++) await premi(SCUDO.meno1);
        expect(statoScudo(), 'a 11 regge ancora').toEqual({ ca: '16', pf: '11/20', scritta: '', alzabile: true });
        await premi(SCUDO.meno1);
        expect(statoScudo()).toEqual({ ca: '14', pf: '10/20', scritta: 'Danneggiato', alzabile: false });
        await ricarica();
        expect(statoScudo(), 'dopo la ricarica').toEqual({ ca: '14', pf: '10/20', scritta: 'Danneggiato', alzabile: false });
        await premi(SCUDO.piu5);
        expect(statoScudo(), 'riparato resta abbassato').toEqual({ ca: '14', pf: '15/20', scritta: '', alzabile: true });
        await premi(SCUDO.alza);
        expect(ca()).toBe('16');
    });

    it('riparare non supera il massimo, e a PF pieni i pulsanti sono spenti', async () => {
        await apri(conScudo());
        const spenti = () => tutti<HTMLButtonElement>('.hp-btn.repair').map(b => b.disabled);
        expect(spenti()).toEqual([true, true]);
        await premi(SCUDO.meno1);
        await premi(SCUDO.meno1);
        await premi(SCUDO.piu5);
        expect(pfScudo()).toBe('20/20');
        expect(spenti()).toEqual([true, true]);
        await meno5();
        await meno5();
        await premi(SCUDO.pieno);
        expect(pfScudo()).toBe('20/20');
    });

    it('il danno si ferma a zero: scudo distrutto', async () => {
        await apri(conScudo());
        for (let i = 0; i < 3; i++) await meno5();
        await premi(SCUDO.meno1);
        await meno5();
        expect(statoScudo()).toEqual({ ca: '14', pf: '0/20', scritta: 'Distrutto', alzabile: false });
        expect(tutti<HTMLButtonElement>('.hp-btn.damage').map(b => b.disabled)).toEqual([true, true]);
    });

    it.each(['.unequip-btn', '.stow-btn'])('tolto da alzato (%s) la CA scende; ripreso ha ancora il danno ed è abbassato', async pulsanteTogli => {
        await apri(conScudo());
        await premi(SCUDO.alza);
        await meno5();
        await premi(pulsanteTogli, posto('scudo'));
        expect(ca()).toBe('14');
        await scegli('scudo', "Scudo d'Acciaio");
        await premi('.give-btn');
        expect(statoScudo()).toEqual({ ca: '14', pf: '15/20', scritta: '', alzabile: true });
    });
});

describe('Armatura e monete', () => {
    it('comprata si paga e si indossa; tolta, la CA torna quella di prima e le monete non tornano', async () => {
        await apri({ currency: { pp: 0, gp: 10, sp: 0, cp: 0 } });
        expect(ca()).toBe('14');
        await scegli('armatura', 'Corsaletto');
        await premi('.buy-btn');
        expect(nome('armatura')).toBe('Corsaletto');
        expect(ca()).toBe('18');
        expect(await borsa()).toBe(200);
        await ricarica();
        expect(ca(), 'dopo la ricarica').toBe('18');
        await premi('.unequip-btn', posto('armatura'));
        expect(ca()).toBe('14');
        expect(posto('armatura').textContent).toContain('Equipaggia armatura');
        await scheda('gear');
        expect(tutti('.gear-item .gear-name').map(pulito), 'tolta, non buttata').toEqual(['Corsaletto']);
        expect(monete()).toBe(200);
    });

    it('riposta e indossata di nuovo gratis: una sola copia, CA 18', async () => {
        const zaino = async () => {
            await scheda('gear');
            const nomi = tutti('.gear-item .gear-name').map(pulito);
            await scheda('defense');
            return nomi;
        };
        await apri();
        await scegli('armatura', 'Corsaletto');
        await premi('.give-btn');
        expect(ca()).toBe('18');
        await premi('.stow-btn', posto('armatura'));
        expect(ca()).toBe('14');
        expect(await zaino(), 'riposta, non buttata').toEqual(['Corsaletto']);
        await scegli('armatura', 'Corsaletto');
        await premi('.give-btn');
        expect(ca()).toBe('18');
        await premi('.unequip-btn', posto('armatura'));
        expect(await zaino()).toEqual(['Corsaletto']);
    });

    it('con le monete giuste si compra, con una moneta di rame in meno il pulsante è spento e non cambia niente', async () => {
        await apri({ currency: { pp: 0, gp: 1, sp: 9, cp: 9 } });
        await scegli('scudo', "Scudo d'Acciaio");
        expect(uno<HTMLButtonElement>('.buy-btn').disabled).toBe(true);
        await premi('.equipment-browser-modal .modal-close');
        expect(posto('scudo').textContent).toContain('Equipaggia scudo');
        expect(await borsa()).toBe(199);
        await scegli('scudo', 'Scudo di Legno');
        await premi('.buy-btn');
        expect(nome('scudo')).toBe('Scudo di Legno');
        expect(pfScudo()).toBe('12/12');
        expect(await borsa()).toBe(99);
    });
});

describe('Resistenze e immunità', () => {
    const elenco = () => tutti('.resistance-item, .immunity-item').map(pulito);
    async function aggiungi(cosa: 'resistenza' | 'immunità', tipo: string, valore?: string) {
        await premi(tutti('.defense-section .header-btn')[0]);
        if (tipo) await scrivi(uno<HTMLSelectElement>('#resistance-type'), tipo);
        if (valore !== undefined) await scrivi(uno<HTMLInputElement>('#resistance-value'), valore);
        await premi(pulsante(`Aggiungi ${cosa}`, uno('.resistances-modal')));
    }

    it('messe, rilette dopo la ricarica e tolte una alla volta', async () => {
        await apri();
        expect(testoPagina()).toContain('Nessuna');
        await aggiungi('resistenza', 'Fire', '7');
        await aggiungi('resistenza', 'All');
        await aggiungi('immunità', 'Poison');
        const tutte = ['Fuoco7', 'Tutto5', 'Immune: Veleno'];
        expect(elenco()).toEqual(tutte);
        await ricarica();
        expect(elenco(), 'dopo la ricarica').toEqual(tutte);
        await premi('.remove-btn', tutti('.resistance-item')[1]);
        expect(elenco()).toEqual(['Fuoco7', 'Immune: Veleno']);
        await premi('.immunity-item .remove-btn');
        expect(elenco()).toEqual(['Fuoco7']);
        await premi('.resistance-item .remove-btn');
        await ricarica();
        expect(elenco()).toEqual([]);
        expect(uno('.empty-resistances').textContent).toContain('Nessuna');
    });

    // I valori vuoti, nulli e negativi: `CharacterSheetPage.gestiScheda.dom.test.tsx`
    it('senza tipo non si aggiunge e la finestra resta aperta', async () => {
        await apri();
        await aggiungi('resistenza', '');
        expect(tutti('.resistances-modal')).toHaveLength(1);
        await premi('.resistances-modal .modal-close');
        await aggiungi('immunità', '');
        await premi('.resistances-modal .modal-close');
        expect(elenco()).toEqual([]);
    });

    it.each([[1, '1'], [6, '3'], [7, '3']])('scelta del background al livello %i: vale %s, cambia tipo, si toglie, e resta dopo la ricarica', async (level, valore) => {
        await apri({ level, backgroundId: getBackgrounds().find(b => b.name === 'Energy Scarred')!.id });
        const tendina = () => uno<HTMLSelectElement>('.defense-background-choice select');
        expect(elenco()).toEqual([]);
        await scrivi(tendina(), 'fire');
        expect(elenco()).toEqual([expect.stringMatching(new RegExp(`^Fuoco${valore}\\D`))]);
        expect(tutti('.resistance-item .remove-btn'), 'viene dal background: si toglie dalla scelta').toEqual([]);
        await scrivi(tendina(), 'cold');
        expect(elenco()).toEqual([expect.stringMatching(new RegExp(`^Freddo${valore}\\D`))]);
        await ricarica();
        expect(tendina().value).toBe('cold');
        expect(elenco()).toHaveLength(1);
        await scrivi(tendina(), '');
        expect(elenco()).toEqual([]);
    });
});
