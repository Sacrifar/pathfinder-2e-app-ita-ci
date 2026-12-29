/**
 * B725: l'id della musa del Bardo nei dati e' `muse_enigma` / `muse_maestro` / `muse_polymath` (classSpecializations.ts), ma i controlli dei talenti
 * confrontavano solo lo slug nudo («enigma»): per un Bardo vero i prerequisiti non risultavano mai soddisfatti.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { meetsDeepLorePrerequisites } from './deepLore';
import { hasEnigmaMuse } from './bardicLore';
import { hasPolymathMuse as esotericPolymathMuse } from './esotericPolymath';
import { hasPolymathMuse as versatileSignatureMuse } from './versatileSignature';
import { hasPolymathMuseForUltimate } from './ultimatePolymath';
import { hasMaestroMuse } from './lingeringComposition';
import { meetsStudiousCapacityPrerequisites } from './studiousCapacity';
import { getAvailableMusesForMultifarious, getAdditionalMuses, hasMuse, getAllMuses } from './multifariousMuse';
import { museMatches } from './bardMuse';

const bard = (muse: string | string[], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName('Bard')!,
    level: 18,
    classSpecializationId: muse,
    skills: [{ name: 'Occultism', proficiency: 'legendary' }] as unknown as Character['skills'],
    ...extra,
} as Character);

describe('musa del Bardo: id dei dati (muse_*) e slug nudo', () => {
    for (const id of ['muse_enigma', 'enigma']) {
        it(`Enigma (${id}): Bardic Lore, Deep Lore e Studious Capacity`, () => {
            expect(hasEnigmaMuse(bard(id))).toBe(true);
            expect(meetsDeepLorePrerequisites(bard(id))).toBe(true);
            expect(meetsStudiousCapacityPrerequisites(bard(id))).toBe(true);
            expect(meetsDeepLorePrerequisites(bard(id, { skills: [{ name: 'Occultism', proficiency: 'master' }] as unknown as Character['skills'] }))).toBe(false);
        });
    }
    for (const id of ['muse_polymath', 'polymath']) {
        it(`Polymath (${id}): Esoteric Polymath, Versatile Signature e Ultimate Polymath`, () => {
            expect(esotericPolymathMuse(bard(id))).toBe(true);
            expect(versatileSignatureMuse(bard(id))).toBe(true);
            expect(hasPolymathMuseForUltimate(bard(id))).toBe(true);
        });
    }
    for (const id of ['muse_maestro', 'maestro']) {
        it(`Maestro (${id}): Lingering Composition`, () => { expect(hasMaestroMuse(bard(id))).toBe(true); });
    }
    it('una musa diversa o una classe diversa non soddisfa il prerequisito', () => {
        expect(hasEnigmaMuse(bard('muse_maestro'))).toBe(false);
        expect(meetsDeepLorePrerequisites(bard('muse_polymath'))).toBe(false);
        expect(hasMaestroMuse(bard('muse_enigma'))).toBe(false);
        expect(meetsDeepLorePrerequisites(bard('muse_enigma', { classId: getClassIdByName('Wizard')! }))).toBe(false);
    });
    it('classSpecializationId come elenco', () => {
        expect(hasEnigmaMuse(bard(['muse_enigma']))).toBe(true);
        expect(museMatches(['x', 'muse_polymath'], 'polymath')).toBe(true);
        expect(museMatches(undefined, 'polymath')).toBe(false);
    });
    it('Multifarious Muse non offre la musa principale salvata con l\'id dei dati; l\'elenco viene dalla classe, senza doppioni', () => {
        const offered = getAvailableMusesForMultifarious(bard('muse_polymath'));
        expect(offered).not.toContain('polymath');
        expect(offered).toContain('enigma');
        expect(getAvailableMusesForMultifarious(bard('polymath'))).not.toContain('polymath');
        // tutte le muse del Bardo (anche warrior, zoophonia, trickster), una volta sola
        expect([...offered].sort()).toEqual(['enigma', 'maestro', 'trickster', 'warrior', 'zoophonia']);
        expect(new Set(offered).size).toBe(offered.length);
    });
    it('Multifarious Muse: la musa aggiuntiva si legge da choiceMap.muse (o da choices[0]) e vale come musa del Bardo', () => {
        const withFeat = (entry: Record<string, unknown>) => bard('muse_polymath', { feats: [{ featId: 'multifarious-muse', level: 4, source: 'class', slotType: 'class', ...entry }] as unknown as Character['feats'] });
        const viaMap = withFeat({ choiceMap: { muse: 'muse_enigma' }, choices: ['x', 'y'] });
        expect(getAdditionalMuses(viaMap)).toEqual(['enigma']);
        expect(hasMuse(viaMap, 'enigma')).toBe(true);
        expect(hasMuse(viaMap, 'muse_enigma')).toBe(true);
        expect(hasMuse(viaMap, 'maestro')).toBe(false);
        expect(getAdditionalMuses(withFeat({ choices: ['Maestro'] }))).toEqual(['maestro']); // salvataggio vecchio: solo il valore
        expect(getAdditionalMuses(withFeat({ choiceMap: { muse: 'polymath' } }))).toEqual([]); // la musa principale non e' «aggiuntiva»
        expect(getAvailableMusesForMultifarious(viaMap)).not.toContain('enigma');
        expect(getAllMuses(viaMap)).toEqual(['polymath', 'enigma']);
    });
});
