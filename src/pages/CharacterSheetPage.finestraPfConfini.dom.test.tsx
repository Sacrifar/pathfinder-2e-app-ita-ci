// @vitest-environment happy-dom
/**
 * Finestra dei PF della scheda vera, ai confini: cura di chi e' Morente, danno oltre i PF massimi, danno preso tutto dai PF temporanei.
 * Player Core, «Hit Points, Healing, and Dying»: tornando a 1 PF o piu' si perde Morente e ci si sveglia; perdendo Morente si diventa Ferito.
 */
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import type { Character } from '../types/character';
import { getConditionSlug } from '../utils/conditionModifiers';
import { apriScheda, assesta, chiudiPagina, guerriero, premi, preparaPagina, riapri, salvato, scrivi, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Guerriero di 5° con 55 PF massimi. Apre la scheda e la finestra dei PF. */
async function apriFinestra(current: number, temporary = 0, conditions: Character['conditions'] = []) {
    const pg = guerriero({ level: 5, conditions });
    await apriScheda({ ...pg, hitPoints: { ...pg.hitPoints, current, temporary } });
    await premi('.hp-bar-container');
}

/** I PF scritti nella barra della scheda: «40/55», con « +3» se ce ne sono di temporanei. */
function barra() {
    const numero = (selettore: string) => document.querySelector(`.survival-header ${selettore}`)?.textContent!.replace(/[^\d]/g, '') ?? '';
    const temporanei = numero('.hp-temporary');
    return `${numero('.hp-current')}/${numero('.hp-max')}${temporanei && ` +${temporanei}`}`;
}
const condizioni = () => salvato().conditions.map(c => `${getConditionSlug(c.id)} ${c.value ?? ''}`.trim()).sort();

const campo = () => uno<HTMLInputElement>('.hp-custom-input[aria-label="PF personalizzati"]');
const righello = () => uno('.hp-ruler');
const applicaRighello = () => uno<HTMLButtonElement>('.hp-ruler-container .hp-btn.apply');
async function tasto(elemento: HTMLElement, key: string, volte = 1) {
    for (let i = 0; i < volte; i++) await act(async () => { elemento.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
    await assesta();
}

/** I modi in cui il giocatore applica un numero scritto nel campo. */
const campi: Record<string, (valore: number) => Promise<void>> = {
    'campo e Invio': async valore => { await scrivi(campo(), String(valore)); await tasto(campo(), 'Enter'); },
    'campo e Applica': async valore => { await scrivi(campo(), String(valore)); await premi(uno('.hp-btn.apply', campo().parentElement!)); },
};
const cure: typeof campi = {
    ...campi,
    'righello e Applica': async valore => { await tasto(righello(), 'ArrowRight', valore); await premi(applicaRighello()); },
};

for (const [modo, cura] of Object.entries(cure)) {
    it(`${modo}: una cura a 0 PF toglie Morente e Privo di sensi e lascia Ferito 1`, async () => {
        await apriFinestra(0, 0, [{ id: 'dying', value: 2 }, { id: 'unconscious' }]);
        expect(condizioni()).toEqual(['dying 2', 'unconscious']);
        await cura(7);
        for (const ricaricata of [false, true]) {
            if (ricaricata) await riapri();
            expect(barra()).toBe('7/55');
            expect(condizioni()).toContain('wounded 1');
            expect(condizioni().filter(c => /dying|unconscious/.test(c))).toEqual([]);
        }
    });
}

for (const [modo, applica] of Object.entries(campi)) {
    it(`${modo}: un numero oltre i PF massimi vale, giu' fino a zero e su fino al massimo`, async () => {
        await apriFinestra(40, 5);
        await applica(-60);
        expect(barra()).toBe('0/55');
        await applica(200);
        expect(barra()).toBe('55/55');
    });
}

it('il righello torna a zero anche se il danno lo prendono tutto i PF temporanei, e non si ripete', async () => {
    await apriFinestra(40, 10);
    await tasto(righello(), 'ArrowLeft', 3);
    expect(righello().getAttribute('aria-valuenow')).toBe('-3');
    await premi(applicaRighello());
    expect(barra()).toBe('40/55 +7');
    expect(righello().getAttribute('aria-valuenow')).toBe('0');
    expect(applicaRighello().disabled).toBe(true);
    await tasto(righello(), 'ArrowLeft');
    await premi(applicaRighello());
    expect(barra(), 'il secondo danno e\' solo quello nuovo').toBe('40/55 +6');
});
