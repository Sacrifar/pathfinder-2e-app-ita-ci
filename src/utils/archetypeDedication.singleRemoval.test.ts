import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { removeDedicationAndArchetypeFeats, removeSingleDedicationEntry } from './archetypeDedication';
import { removeExtraFeatSlot } from './customSlotRemoval';
import { ensureEldritchTricksterDedication } from './rogueEldritchTrickster';
import { recalculateCharacter } from './characterRecalculator';

type F = Character['feats'][number];
// picked through a Custom Feat Choice slot of type class (the extra slots have no 'archetype' type)
const manual = (featId: string, level: number) => ({ featId, level, source: 'class', slotType: 'class', customSlot: true }) as unknown as F;

// Eldritch Trickster Rogue: the racket grants Wizard Dedication at level 1; a hand-picked copy at level 2 (plus
// Basic Wizard Spellcasting at 4) is stored next to it.
const trickster = (): Character => {
    const c = {
        ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 4,
        classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'wizard',
        extraFeatSlots: [{ type: 'class', level: 2 }],
        feats: [manual('wizard-dedication', 2), manual('basic-wizard-spellcasting', 4)],
    } as Character;
    return ensureEldritchTricksterDedication(c);
};

describe('removing a Dedication that is also granted (Eldritch Trickster)', () => {
    it('removeSingleDedicationEntry: only the hand-picked copy goes, the archetype feat and the granted copy stay', () => {
        const c = trickster();
        expect(c.feats.filter(f => f.featId === 'wizard-dedication')).toHaveLength(2);
        const r = removeSingleDedicationEntry(c, 'wizard-dedication')!;
        expect(r.feats.map(f => f.featId).sort()).toEqual(['basic-wizard-spellcasting', 'wizard-dedication']);
        expect(r.feats.find(f => f.featId === 'wizard-dedication')?.grantedBy).toBe('eldritch-trickster');
        // survives the recalculation (the granted copy is rebuilt only when missing)
        const rc = recalculateCharacter(r);
        expect(rc.feats.filter(f => f.featId === 'wizard-dedication')).toHaveLength(1);
        expect(rc.feats.some(f => f.featId === 'basic-wizard-spellcasting')).toBe(true);
    });

    it('preferredIndex picks the copy; an index that is not a copy falls back to the manual one', () => {
        const c = trickster();
        const grantedIdx = c.feats.findIndex(f => f.grantedBy === 'eldritch-trickster');
        expect(removeSingleDedicationEntry(c, 'wizard-dedication', grantedIdx)!.feats.some(f => f.grantedBy === 'eldritch-trickster')).toBe(false);
        const spellIdx = c.feats.findIndex(f => f.featId === 'basic-wizard-spellcasting');
        expect(removeSingleDedicationEntry(c, 'wizard-dedication', spellIdx)!.feats.some(f => f.featId === 'basic-wizard-spellcasting')).toBe(true);
    });

    it('without a duplicate it returns null and the whole archetype goes as before', () => {
        const c = { ...trickster(), classSpecializationId: undefined, feats: [manual('wizard-dedication', 2), manual('basic-wizard-spellcasting', 4)] } as unknown as Character;
        expect(removeSingleDedicationEntry(c, 'wizard-dedication')).toBeNull();
        expect(removeDedicationAndArchetypeFeats(c, 'wizard-dedication').character.feats).toHaveLength(0);
    });

    it('custom slot removal: the copy in the slot goes, Basic Wizard Spellcasting and the granted copy stay', () => {
        const c = trickster();
        const r = removeExtraFeatSlot(c, 0);
        expect(r.extraFeatSlots).toBeUndefined();
        expect(r.feats.map(f => f.featId).sort()).toEqual(['basic-wizard-spellcasting', 'wizard-dedication']);
        expect(r.feats.find(f => f.featId === 'wizard-dedication')?.grantedBy).toBe('eldritch-trickster');
    });

    it('custom slot removal without a duplicate still removes the whole archetype', () => {
        const c = { ...trickster(), classSpecializationId: undefined, feats: [manual('wizard-dedication', 2), manual('basic-wizard-spellcasting', 4)] } as unknown as Character;
        const r = removeExtraFeatSlot(c, 0);
        expect(r.feats).toHaveLength(0);
    });
});
