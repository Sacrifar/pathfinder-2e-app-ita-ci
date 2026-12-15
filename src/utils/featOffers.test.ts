import { describe, expect, it } from 'vitest';
import { getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { checkSlotFeatPrerequisites, getSlotFeats } from './featOffers';

const ladro = (archer: number): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 10,
    archetypeDedications: { archer: { dedicationLevel: archer, featsCount: 1 } },
});
const posto = (character: Character, level: number, archetypeOnly = true) => ({
    character, level, category: 'class' as const, archetypeOnly,
    classId: archetypeOnly ? undefined : character.classId,
});

describe('talenti aggiuntivi nel posto aperto', () => {
    it('una Dedizione futura non offre Assisting Shot al 4°, neppure come anteprima', () => {
        const f = getFeatById('assisting-shot')!;
        const c = ladro(8);
        expect(getSlotFeats([f], posto(c, 4))).toEqual([]);
        expect(getSlotFeats([f], posto(c, 8))).toHaveLength(1);
        expect(c.archetypeDedications!.archer.dedicationLevel).toBe(8);
    });

    it('Running Reload usa il livello minore in entrambi gli ordini e ignora le vie future', () => {
        const f = getFeatById('running-reload')!;
        const hunter = { 'game hunter': { dedicationLevel: 2, featsCount: 3 } };
        const archer = { archer: { dedicationLevel: 4, featsCount: 3 } };
        for (const archetypeDedications of [{ ...hunter, ...archer }, { ...archer, ...hunter }]) {
            const c = { ...ladro(4), archetypeDedications };
            expect(getSlotFeats([f], posto(c, 6))).toHaveLength(1);
            expect(getSlotFeats([f], posto(c, 5))).toEqual([]);
        }
        const future = { ...ladro(8), archetypeDedications: { ...hunter, ...ladro(8).archetypeDedications } };
        expect(getSlotFeats([f], posto(future, 6))).toEqual([]);
    });

    it('il posto di classe del Ladro usa il livello dell’Arciere, quello del Guerriero conserva la via nativa', () => {
        const f = getFeatById('assisting-shot')!;
        const c = ladro(2);
        expect(getSlotFeats([f], posto(c, 4, false)).map(x => x.id)).toEqual([f.id]);
        expect(getSlotFeats([f], posto(c, 2, false))).toEqual([]);
        expect(getSlotFeats([f], posto({ ...c, classId: getClassIdByName('Fighter')! }, 2, false))).toEqual([f]);
        expect(f.level).toBe(2);
    });

    it('la Dedizione sostituita non vale come prerequisito implicito del talento aggiuntivo', () => {
        const c = ladro(4);
        const f = getFeatById('assisting-shot')!;
        expect(checkSlotFeatPrerequisites(f, c, { ...c, level: 4, archetypeDedications: {} }, { archetypeOnly: true }).met).toBe(false);
    });

    it('il tetto numerico del pacchetto conta anche le copie conservate sopra livello', () => {
        const f = { ...getFeatById('additional-lore')!, id: 'custom:prova', rawId: undefined, maxTakable: 2 };
        const c = ladro(2);
        const copy = { featId: f.id, level: 1, source: 'skill' as const, slotType: 'skill' as const };
        const query = { character: { ...c, feats: [copy] }, level: 2, category: 'skill' as const };
        expect(getSlotFeats([f], query)).toEqual([f]);
        const pieno = { ...query, character: { ...c, feats: [copy, { ...copy, level: 12 }] } };
        expect(getSlotFeats([f], pieno)).toEqual([]);
        // Anche la preselezione, aperta dal dettaglio senza passare per la lista.
        expect(checkSlotFeatPrerequisites(f, pieno.character, query.character).met).toBe(false);
        expect(getSlotFeats([{ ...f, maxTakable: null }], pieno)).toHaveLength(1);
    });
});
