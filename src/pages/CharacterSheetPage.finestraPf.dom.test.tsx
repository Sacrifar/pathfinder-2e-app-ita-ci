// @vitest-environment happy-dom
/**
 * Danni e cure dalla finestra «Gestione Punti Ferita» della scheda vera: campo con Invio e con Applica, righello, valori nulli o non validi.
 * Player Core, «Hit Points, Healing, and Dying»: i danni tolgono prima i PF temporanei, le cure non superano il massimo e non li toccano.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { getConditionSlug } from '../utils/conditionModifiers';
import { apriScheda, assesta, chiudiPagina, guerriero, premi, preparaPagina, riapri, salvato, scrivi, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Guerriero di 5° con Cos +1 e senza stirpe: 5 × (10 + 1) = 55 PF. Apre la scheda e la finestra dei PF. */
async function apriFinestra(current: number, temporary = 0) {
    const pg = guerriero({ level: 5 });
    await apriScheda({ ...pg, hitPoints: { ...pg.hitPoints, current, temporary } });
    await premi('.hp-bar-container');
}

/** I PF scritti nella barra della scheda: «40/55», con «(+3)» se ce ne sono di temporanei. */
function barra() {
    const numero = (selettore: string) => document.querySelector(`.survival-header ${selettore}`)?.textContent!.replace(/[^\d]/g, '') ?? '';
    const temporanei = numero('.hp-temporary');
    return `${numero('.hp-current')}/${numero('.hp-max')}${temporanei && ` +${temporanei}`}`;
}

const campo = () => uno<HTMLInputElement>('.hp-custom-input[aria-label="PF personalizzati"]');
const applicaCampo = () => campo().parentElement!.querySelector<HTMLButtonElement>('.hp-btn.apply')!;
const righello = () => uno('.hp-ruler');
const applicaRighello = () => uno<HTMLButtonElement>('.hp-ruler-container .hp-btn.apply');

async function tasto(elemento: HTMLElement, key: string, volte = 1) {
    for (let i = 0; i < volte; i++) await act(async () => { elemento.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
    await assesta();
}

/** I tre modi in cui il giocatore applica un numero. */
const modi: Record<string, (valore: number) => Promise<void>> = {
    'campo e Invio': async valore => { await scrivi(campo(), String(valore)); await tasto(campo(), 'Enter'); },
    'campo e Applica': async valore => { await scrivi(campo(), String(valore)); await premi(applicaCampo()); },
    'righello e Applica': async valore => {
        await tasto(righello(), valore < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(valore));
        expect(righello().getAttribute('aria-valuenow')).toBe(String(valore));
        await premi(applicaRighello());
    },
};

for (const [modo, applica] of Object.entries(modi)) {
    describe(modo, () => {
        for (const { caso, pf, temp, valore, atteso } of [
            { caso: '-7 senza PF temporanei', pf: 40, temp: 0, valore: -7, atteso: '33/55' },
            { caso: '-7 con 5 temporanei: finiscono i 5, ne mancano 2', pf: 40, temp: 5, valore: -7, atteso: '38/55' },
            { caso: '-7 con 10 temporanei: ne restano 3', pf: 40, temp: 10, valore: -7, atteso: '40/55 +3' },
            { caso: '+7 senza PF temporanei', pf: 40, temp: 0, valore: 7, atteso: '47/55' },
            { caso: '+7 con 5 temporanei: restano 5', pf: 40, temp: 5, valore: 7, atteso: '47/55 +5' },
            { caso: '+7 a 50 si ferma al massimo', pf: 50, temp: 0, valore: 7, atteso: '55/55' },
            { caso: '-7 a 4 si ferma a zero', pf: 4, temp: 0, valore: -7, atteso: '0/55' },
        ]) {
            it(caso, async () => {
                await apriFinestra(pf, temp);
                await applica(valore);
                expect(barra()).toBe(atteso);
                await riapri();
                expect(barra(), 'dopo la ricarica').toBe(atteso);
            });
        }

        it('due volte di seguito: ogni numero conta una volta sola', async () => {
            await apriFinestra(40);
            await applica(-7);
            expect(barra()).toBe('33/55');
            await applica(3);
            expect(barra()).toBe('36/55');
        });
    });
}

describe('zero e testo non valido', () => {
    for (const modo of ['campo e Invio', 'campo e Applica']) {
        it(`${modo}: zero lascia Privo di sensi, una cura vera sveglia`, async () => {
            const pg = guerriero({ level: 5, conditions: [{ id: 'unconscious' }] });
            await apriScheda({ ...pg, hitPoints: { ...pg.hitPoints, current: 30 } });
            await premi('.hp-bar-container');
            const prima = salvato().conditions;
            expect(prima).toHaveLength(1);
            await modi[modo](0);
            expect(barra()).toBe('30/55');
            expect(salvato().conditions).toEqual(prima);
            await riapri();
            expect(salvato().conditions).toEqual(prima);
            await premi('.hp-bar-container');
            await modi[modo](1);
            expect(barra()).toBe('31/55');
            expect(salvato().conditions.map(c => getConditionSlug(c.id))).toEqual(['prone']);
        });
    }

    it('zero non cambia i PF', async () => {
        await apriFinestra(40, 5);
        await modi['campo e Invio'](0);
        expect(barra()).toBe('40/55 +5');
        await modi['campo e Applica'](0);
        expect(barra()).toBe('40/55 +5');
    });

    it('un testo che non e\' un numero non cambia niente e il campo funziona ancora', async () => {
        await apriFinestra(40, 5);
        for (const testo of ['', '-', 'abc', '--7']) {
            await scrivi(campo(), testo);
            await tasto(campo(), 'Enter');
            expect(barra(), `«${testo}»`).toBe('40/55 +5');
        }
        await modi['campo e Invio'](-7);
        expect(barra()).toBe('38/55');
    });

    it('con il campo vuoto e con il righello a zero i pulsanti Applica sono spenti', async () => {
        await apriFinestra(40);
        expect(applicaCampo().disabled).toBe(true);
        expect(applicaRighello().disabled).toBe(true);
        await tasto(righello(), 'ArrowLeft');
        expect(applicaRighello().disabled).toBe(false);
        await tasto(righello(), 'ArrowRight');
        expect(applicaRighello().disabled).toBe(true);
    });

    it('dopo Applica campo e righello tornano vuoti', async () => {
        await apriFinestra(40);
        await modi['campo e Invio'](-7);
        expect(campo().value).toBe('');
        await modi['righello e Applica'](-7);
        expect(righello().getAttribute('aria-valuenow')).toBe('0');
        expect(barra()).toBe('26/55');
    });
});
