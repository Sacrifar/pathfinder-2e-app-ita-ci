/**
 * Setter dell'Animista: ogni aggiornamento restituisce un nuovo Character (AGENTS.md, builder-mode).
 * Prima scrivevano dentro `animistApparitions` del personaggio di partenza (copiavano solo il primo livello).
 * L'ingresso è congelato a ogni livello: una scrittura in place fa fallire il test.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import {
    initializeAnimistApparitions, setAnimisticPractice, setAttunedApparitions, setEternalGuideSettlement,
    setPrimaryApparition, setSpiritFamiliar, migrateRelinquishControl,
} from './animistApparitions';

const A = 'crafter-in-the-vault';
const B = 'custodian-of-groves';
const C = 'echo-of-lost-moments';

function congela<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(congela);
        Object.freeze(value);
    }
    return value;
}

function animista(extra: Partial<NonNullable<Character['animistApparitions']>> = {}, level = 8): Character {
    return congela({
        ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level,
        animistApparitions: {
            boundApparitions: [A, B], primaryApparition: A,
            spiritFamiliar: { apparitionId: A, active: true, abilities: [] },
            ...extra,
        },
    } as Character);
}

describe('Animista: primaria e famiglio solo tra le apparizioni attive', () => {
    // livello 8: tetto 3; il terzo posto è vuoto, C è parcheggiata al quarto
    const parcheggiata = () => animista({ boundApparitions: [A, B, '', C] });

    it.each([['posto vuoto', ''], ['apparizione parcheggiata', C], ['apparizione non legata', 'imposter-in-hidden-places']])(
        '%s: primaria e famiglio restano quelli di prima', (_caso, id) => {
            const prima = parcheggiata();
            expect(setPrimaryApparition(prima, id).animistApparitions?.primaryApparition).toBe(A);
            expect(setSpiritFamiliar(prima, id).animistApparitions?.spiritFamiliar?.apparitionId).toBe(A);
        },
    );

    it('famiglio senza apparizione (voce «nessuno» del menu): si toglie', () => {
        expect(setSpiritFamiliar(parcheggiata(), undefined).animistApparitions?.spiritFamiliar).toBeUndefined();
    });
});

describe('Animista: setter immutabili', () => {
    const casi: Array<[string, (c: Character) => Character, (a: NonNullable<Character['animistApparitions']>) => unknown, unknown]> = [
        ['setAttunedApparitions', c => setAttunedApparitions(c, [B, C]), a => [a.boundApparitions, a.primaryApparition], [[B, C], B]],
        ['setPrimaryApparition', c => setPrimaryApparition(c, B), a => a.primaryApparition, B],
        ['setAnimisticPractice', c => setAnimisticPractice(c, 'seer'), a => a.animisticPractice, 'seer'],
        ['setSpiritFamiliar', c => setSpiritFamiliar(c, B), a => a.spiritFamiliar?.apparitionId, B],
        ['setEternalGuideSettlement', c => setEternalGuideSettlement(c, 'Absalom'), a => a.eternalGuideSettlement, 'Absalom'],
    ];

    it('migra il vecchio comando di Pratica senza mutare il salvataggio', () => {
        const c = animista();
        const old = { ...c, animistApparitions: { ...c.animistApparitions!, relinquishControlActive: true } };
        const updated = migrateRelinquishControl(old);
        expect(old.animistApparitions.relinquishControlActive).toBe(true);
        expect(updated.animistApparitions?.relinquishControlActive).toBeUndefined();
        expect(migrateRelinquishControl(updated)).toBe(updated);
    });

    it.each(casi)('%s: nuovo personaggio, originale intatto', (_nome, applica, leggi, atteso) => {
        const prima = animista();
        const foto = JSON.stringify(prima.animistApparitions);
        const dopo = applica(prima);
        expect(dopo).not.toBe(prima);
        expect(dopo.animistApparitions).not.toBe(prima.animistApparitions);
        expect(leggi(dopo.animistApparitions!)).toEqual(atteso);
        expect(JSON.stringify(prima.animistApparitions)).toBe(foto);
    });

    it('initializeAnimistApparitions: non scrive sul personaggio ricevuto (stato assente o oltre il tetto)', () => {
        const senza = congela({ ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level: 3 } as Character);
        expect(initializeAnimistApparitions(senza).animistApparitions?.boundApparitions).toEqual([]);
        expect(senza.animistApparitions).toBeUndefined();

        // oltre il tetto del livello nulla si taglia (le scelte non si cancellano per il livello)
        const troppe = animista({ boundApparitions: [A, B, C] }, 1);
        expect(initializeAnimistApparitions(troppe).animistApparitions?.boundApparitions).toEqual([A, B, C]);
        expect(troppe.animistApparitions?.boundApparitions).toEqual([A, B, C]);
    });
});
