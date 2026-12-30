import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import { getFeatById, getSpells } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { getSorcererBloodlineFocusSpells } from '../utils/sorcererBloodlineSpells';
import { checkPrerequisites } from './prereqValidator';

/**
 * Prerequisiti «<incantesimo> sorcerer bloodline spell» (Ali Possenti, Respiro del Discepolo, Nube Deviante del Discepolo del Drago):
 * l'incantesimo di lignaggio dello Stregone deve essere uno di quelli che il personaggio ha davvero (iniziale sempre; avanzato e
 * maggiore con Lignaggio Avanzato / Maggiore). F-1 del QA sull'insieme.
 */
function drago(level: number, featSlugs: string[]): Character {
    return {
        classId: getClassIdByName('Sorcerer') ?? '',
        classSpecializationId: 'bloodline_draconic',
        level,
        feats: featSlugs.map(featId => ({ featId, level: 1, source: 'class' })),
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 },
        spellcasting: {
            tradition: 'arcane', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 } }, knownSpells: [], focusPool: { current: 0, max: 0 },
        },
    } as unknown as Character;
}
const nameOf = (id: string) => getSpells().find(s => s.id === id)?.name;
const dedica = 'dragon-disciple-dedication';
const feat = (rawId: string) => getFeatById(rawId)!;
const ALI_POSSENTI = 'SlXLsuxBHeUyUPII';
const NUBE_DEVIANTE = 'VYdZmTifZRkRF7ey';
const RESPIRO_DEL_DISCEPOLO = 'cHOALlKY1XsCj3Fe';

describe('prerequisito «sorcerer bloodline spell» (Discepolo del Drago)', () => {
    it('i dati: lo Stregone draconico ha Dragon Breath (avanzato) e Dragon Wings (maggiore)', () => {
        const names = getSorcererBloodlineFocusSpells(drago(18, ['advanced-bloodline', 'greater-bloodline'])).map(nameOf);
        expect(names).toContain('Dragon Breath');
        expect(names).toContain('Dragon Wings');
    });

    it('Ali Possenti e Nube Deviante: soddisfatti con Lignaggio Maggiore', () => {
        const ch = drago(18, [dedica, 'advanced-bloodline', 'greater-bloodline']);
        expect(checkPrerequisites(feat(ALI_POSSENTI), ch).reasons).toEqual([]);
        expect(checkPrerequisites(feat(NUBE_DEVIANTE), ch).reasons).toEqual([]);
    });

    it('Respiro del Discepolo: soddisfatto con Lignaggio Avanzato', () => {
        const ch = drago(16, [dedica, 'advanced-bloodline']);
        expect(checkPrerequisites(feat(RESPIRO_DEL_DISCEPOLO), ch).met).toBe(true);
    });

    it('Classe Doppia: Stregone draconico come seconda classe, con i talenti dello slot della seconda classe', () => {
        const empty = createEmptyCharacter();
        const advanced = getFeats().find(f => f.id === 'advanced-bloodline')!;
        const dual = (withAdvanced: boolean): Character => ({
            ...empty, level: 16,
            classId: getClassIdByName('Fighter') ?? '',
            secondaryClassId: getClassIdByName('Sorcerer') ?? '',
            secondaryClassSpecializationId: 'bloodline_draconic',
            variantRules: { ...empty.variantRules, dualClass: true },
            feats: [
                { featId: dedica, level: 2, source: 'archetype' },
                ...(withAdvanced ? [{ featId: advanced.rawId || advanced.id, level: 6, source: 'class', slotType: 'secondClass' }] : []),
            ],
        } as unknown as Character);
        expect(checkPrerequisites(feat(RESPIRO_DEL_DISCEPOLO), dual(true)).reasons).toEqual([]);
        expect(checkPrerequisites(feat(RESPIRO_DEL_DISCEPOLO), dual(false)).met).toBe(false);
    });

    it('senza il talento che dà l\'incantesimo il prerequisito resta non soddisfatto', () => {
        const ch = drago(18, [dedica]);
        expect(checkPrerequisites(feat(RESPIRO_DEL_DISCEPOLO), ch).met).toBe(false);
        expect(checkPrerequisites(feat(ALI_POSSENTI), ch).met).toBe(false);
    });
});
