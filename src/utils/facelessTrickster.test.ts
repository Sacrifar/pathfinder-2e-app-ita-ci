import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSpells } from '../data/pf2e-loader';
import { getFacelessTricksterSpells, hasFacelessTrickster, isFacelessTricksterSpell } from './facelessTrickster';
import { getSignatureSpellLimit, isSignatureSpell } from './spellHeightening';

const bard = (level: number, feats: [string, number][] = [], classId = getClassIdByName('Bard')!): Character => ({
    ...createEmptyCharacter(), level, classId,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const })),
    spellcasting: {
        tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained',
        spellSlots: Object.fromEntries(Array.from({ length: Math.ceil(level / 2) }, (_, i) => [i + 1, { max: 2, used: 0 }])),
        knownSpells: [], cantrips: 0,
    },
} as unknown as Character);

describe('Faceless Trickster (Bard, level 8)', () => {
    it('grants Pest Form (rank 1) and Animal Form (rank 2) with the feat, by slug or _id', () => {
        const pest = getSpells().find(s => s.name === 'Pest Form')!;
        const animal = getSpells().find(s => s.name === 'Animal Form')!;
        for (const featId of ['faceless-trickster', '1UjbjLKStciBzeA7']) {
            const c = bard(8, [[featId, 8]]);
            expect(hasFacelessTrickster(c)).toBe(true);
            expect(getFacelessTricksterSpells(c)).toEqual([{ id: pest.id, rank: 1 }, { id: animal.id, rank: 2 }]);
            expect(isFacelessTricksterSpell(c, pest.id)).toBe(true);
        }
    });

    it('nothing without the feat, above the character level, or ', () => {
        expect(getFacelessTricksterSpells(bard(8))).toEqual([]);
        expect(getFacelessTricksterSpells(bard(7, [['faceless-trickster', 8]]))).toEqual([]);
    });

    it('both spells are signature without using the signature slots, and only while the feat applies', () => {
        const pest = getSpells().find(s => s.name === 'Pest Form')!;
        const withFeat = bard(8, [['faceless-trickster', 8]]);
        const without = bard(8);
        expect(isSignatureSpell(withFeat, pest.id)).toBe(true);
        expect(isSignatureSpell(without, pest.id)).toBe(false);
        expect(withFeat.spellcasting?.signatureSpells ?? []).toEqual([]);       // not stored: derived
        expect(getSignatureSpellLimit(withFeat)).toBe(getSignatureSpellLimit(without)); // "in addition to" the chosen ones
        expect(isSignatureSpell({ ...withFeat, level: 7 }, pest.id)).toBe(false);       // level down: gone, level up: back
    });
});
