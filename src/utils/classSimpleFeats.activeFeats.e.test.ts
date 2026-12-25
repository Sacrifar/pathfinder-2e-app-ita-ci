// Archetype-slot feats (e.g. from a multiclass Dedication) are inactive while Free Archetype is off: the class detectors
// of inventor/investigator/psychic/wizard must not see them. With freeArchetype on they are active again.
import { describe, it, expect } from 'vitest';
import type { Character, CharacterFeat } from '../types/character';
import { hasMegatonStrike, hasLockOn } from './inventorSimpleFeats';
import { hasKnownWeaknesses, hasThatsOdd, getInvestigationInfo } from './investigatorSimpleFeats';
import { hasPsiBurst, hasAmpFocus, hasMentalBuffer } from './psychicSimpleFeats';
import {
    hasNonlethalSpell,
    hasSpellbookProdigy,
    getArcaneBreadthCount,
    hasWizardFeat,
} from './wizardSimpleFeats';

const archetypeFeat = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({
    featId,
    level: 4,
    source: 'class',
    slotType: 'archetype',
    ...extra,
});

const make = (feats: CharacterFeat[], freeArchetype?: boolean, extra: Partial<Character> = {}): Character =>
    ({
        level: 10,
        feats,
        ...(freeArchetype === undefined ? {} : { variantRules: { freeArchetype } }),
        ...extra,
    }) as unknown as Character;

describe('inventor detectors respect inactive archetype feats', () => {
    it('Megaton Strike in an archetype slot: false without Free Archetype, true with it', () => {
        const feats = [archetypeFeat('megaton-strike')];
        expect(hasMegatonStrike(make(feats))).toBe(false);
        expect(hasMegatonStrike(make(feats, false))).toBe(false);
        expect(hasMegatonStrike(make(feats, true))).toBe(true);
    });

    it('a class-slot feat stays active whatever the variant, a child of an inactive feat follows it', () => {
        expect(hasLockOn(make([{ featId: 'lock-on', level: 10, source: 'class', slotType: 'class' }]))).toBe(true);
        const child = [archetypeFeat('megaton-strike'), archetypeFeat('lock-on', { grantedBy: 'megaton-strike' })];
        expect(hasLockOn(make(child))).toBe(false);
        expect(hasLockOn(make(child, true))).toBe(true);
    });
});

describe('investigator detectors respect inactive archetype feats', () => {
    it('Known Weaknesses in an archetype slot', () => {
        const feats = [archetypeFeat('known-weaknesses', { level: 1 })];
        expect(hasKnownWeaknesses(make(feats))).toBe(false);
        expect(hasKnownWeaknesses(make(feats, true))).toBe(true);
    });

    it("That's Odd matches slug and _id only while active", () => {
        expect(hasThatsOdd(make([archetypeFeat('pIHjH1x0AVtiX5Tv', { level: 1 })]))).toBe(false);
        expect(hasThatsOdd(make([archetypeFeat('pIHjH1x0AVtiX5Tv', { level: 1 })], true))).toBe(true);
    });

    it('getInvestigationInfo reads the active feats', () => {
        const feats = [archetypeFeat('ongoing-investigation')];
        const off = getInvestigationInfo(make(feats));
        const on = getInvestigationInfo(make(feats, true));
        expect(off.hasOngoingInvestigation).toBe(false);
        expect(on.hasOngoingInvestigation).toBe(true);
    });
});

describe('psychic detectors respect inactive archetype feats', () => {
    it('Psi Burst in an archetype slot', () => {
        const feats = [archetypeFeat('psi-burst', { level: 2 })];
        expect(hasPsiBurst(make(feats))).toBe(false);
        expect(hasPsiBurst(make(feats, true))).toBe(true);
    });

    it('Amp Focus by _id and Mental Buffer', () => {
        // PG di livello 12: la voce e' presa a L12 (sopra il livello un talento non ha effetto, getEffectiveFeats)
        expect(hasAmpFocus(make([archetypeFeat('ikjPRBeBUWV6hYFF', { level: 12 })], undefined, { level: 12 }))).toBe(false);
        expect(hasAmpFocus(make([archetypeFeat('ikjPRBeBUWV6hYFF', { level: 12 })], true, { level: 12 }))).toBe(true);
        expect(hasMentalBuffer(make([archetypeFeat('mental-buffer', { level: 1 })]))).toBe(false);
        expect(hasMentalBuffer(make([archetypeFeat('mental-buffer', { level: 1 })], true))).toBe(true);
    });
});

describe('wizard detectors respect inactive archetype feats', () => {
    it('Nonlethal Spell in an archetype slot', () => {
        const feats = [archetypeFeat('nonlethal-spell', { level: 2 })];
        expect(hasNonlethalSpell(make(feats))).toBe(false);
        expect(hasNonlethalSpell(make(feats, true))).toBe(true);
    });

    it('Spellbook Prodigy by _id', () => {
        const feats = [archetypeFeat('FCzfh8QHMo7QJpAM', { level: 1 })];
        expect(hasSpellbookProdigy(make(feats))).toBe(false);
        expect(hasSpellbookProdigy(make(feats, true))).toBe(true);
    });

    it('Arcane Breadth ignores inactive copies and counts two active slots only once', () => {
        // Player Core p. 223, description «Increase the spell slots ... by 1», senza Special per riprenderlo.
        // The Dedication the feat requires sits in a class slot, always active: only the feat's own slot decides
        const dedication: CharacterFeat = { featId: 'wizard-dedication', level: 2, source: 'class', slotType: 'class' };
        const free = archetypeFeat('arcane-breadth', { level: 8 });
        expect(getArcaneBreadthCount(make([dedication, free], false))).toBe(0);
        expect(getArcaneBreadthCount(make([dedication, free], true))).toBe(1);

        const regular: CharacterFeat = { featId: 'arcane-breadth', level: 10, source: 'class', slotType: 'class' };
        expect(getArcaneBreadthCount(make([dedication, free, regular], false))).toBe(1);
        expect(getArcaneBreadthCount(make([dedication, free, regular], true))).toBe(1);
        expect(getArcaneBreadthCount(make([dedication]))).toBe(0);
        expect(getArcaneBreadthCount(make([]))).toBe(0);
    });

    it('hasWizardFeat needs the feat active and the wizard class', () => {
        const feats = [archetypeFeat('shift-spell', { level: 14 })];
        const wizard = { classId: 'RwjIZzIxzPpUglnK', level: 14 }; // livello della voce (sopra il livello un talento non ha effetto)
        expect(hasWizardFeat(make(feats, false, wizard), 'shift-spell')).toBe(false);
        expect(hasWizardFeat(make(feats, true, wizard), 'shift-spell')).toBe(true);
    });
});
