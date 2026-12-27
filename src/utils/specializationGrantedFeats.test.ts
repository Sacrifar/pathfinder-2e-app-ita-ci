import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getClassIdByName } from '../data/classMetadata';
import { ensureSpecializationGrantedFeats } from './specializationGrantedFeats';
import { applyClassSpecializationSelection } from './characterSelections';
import { getOptionalRollModifiers } from './situationalEffects';
import { getFeatGrantedActionNames } from './featGrantedActions';
import { getActions } from '../data/pf2e-loader';

const investigator = (spec: string, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Investigator')!, classSpecializationId: spec, ...extra,
});
const ids = (c: Character) => c.feats.map(f => f.featId).sort();

describe('ensureSpecializationGrantedFeats', () => {
    it('restores Quick Identification for an Esoterica Investigator saved without it, once', () => {
        const old = investigator('method_esoterica');
        expect(old.feats).toHaveLength(0);
        const fixed = recalculateCharacter(old);
        expect(fixed.feats.filter(f => f.featId === 'quick-identification')).toHaveLength(1);
        // D2 (user decision): Esoterica L3 now also gets the Palatine Detective Dedication automatically, so feats[0] is no longer Quick Identification
        expect(fixed.feats.find(f => f.featId === 'quick-identification')).toMatchObject({ level: 1, grantedBy: 'specialization:method_esoterica' });
        // recalculating again does not duplicate it
        expect(recalculateCharacter(fixed).feats.filter(f => f.featId === 'quick-identification')).toHaveLength(1);
    });

    it('restores the feats of the other four methodologies', () => {
        expect(ids(recalculateCharacter(investigator('method_alchemy')))).toEqual(['alchemical-crafting']);
        expect(ids(recalculateCharacter(investigator('method_forensic')))).toEqual(['battle-medicine', 'forensic-acumen']);
        expect(ids(recalculateCharacter(investigator('method_interrogation')))).toEqual(['no-cause-for-alarm']);
        expect(ids(recalculateCharacter(investigator('method_empiricism')))).toEqual(["that's-odd"]);
    });

    it('is the same object when nothing is missing and ignores a feat the player already owns (slug or Foundry id)', () => {
        const done = applyClassSpecializationSelection(investigator('method_esoterica', { classSpecializationId: undefined }), 'method_esoterica');
        expect(ensureSpecializationGrantedFeats(done)).toBe(done);
        // a copy active at the grant's level (1): no duplicate (Foundry id and slug)
        const own = investigator('method_esoterica', { feats: [{ featId: 'IlOQuCQIhjJpig3S', level: 1, source: 'skill', slotType: 'skill' }] });
        expect(ensureSpecializationGrantedFeats(own)).toBe(own);
        const ownSlug = investigator('method_forensic', { feats: [{ featId: 'battle-medicine', level: 1, source: 'skill', slotType: 'skill' }] });
        expect(ids(ensureSpecializationGrantedFeats(ownSlug))).toEqual(['battle-medicine', 'forensic-acumen']);
    });

    // L-r (coordinator decision, same rule as the other grants): a copy taken ABOVE the grant's level holds only from its own level,
    // so it does not cover the level-1 grant at the levels below. The copy stays listed (builder-mode).
    it('a hand-picked copy taken above level 1 (5, character level 3) does not block the level-1 grant; a copy at level 1 does', () => {
        const high = investigator('method_forensic', { feats: [{ featId: 'battle-medicine', level: 5, source: 'skill', slotType: 'skill' }] });
        const restored = ensureSpecializationGrantedFeats(high);
        expect(restored.feats.filter(f => f.featId === 'battle-medicine').map(f => [f.level, f.grantedBy ?? null])).toEqual([[5, null], [1, 'specialization:method_forensic']]);
        const highRaw = investigator('method_esoterica', { feats: [{ featId: 'IlOQuCQIhjJpig3S', level: 5, source: 'skill', slotType: 'skill' }] });
        expect(ensureSpecializationGrantedFeats(highRaw).feats.some(f => f.grantedBy === 'specialization:method_esoterica')).toBe(true);
        const low = investigator('method_forensic', { feats: [{ featId: 'battle-medicine', level: 1, source: 'skill', slotType: 'skill' }] });
        expect(ensureSpecializationGrantedFeats(low).feats.filter(f => f.featId === 'battle-medicine')).toHaveLength(1);
        // idempotent: the grant just restored counts as itself
        expect(ensureSpecializationGrantedFeats(restored)).toBe(restored);
    });

    it('the selection path follows the same rule (copy at 5 does not block; copy at 1 does) and keeps the manual copy', () => {
        const base = (level: number) => investigator('', { classSpecializationId: undefined, feats: [{ featId: 'battle-medicine', level, source: 'skill', slotType: 'skill' }] });
        const high = applyClassSpecializationSelection(base(5), 'method_forensic');
        expect(high.feats.filter(f => f.featId === 'battle-medicine')).toHaveLength(2);
        const low = applyClassSpecializationSelection(base(1), 'method_forensic');
        expect(low.feats.filter(f => f.featId === 'battle-medicine')).toHaveLength(1);
    });

    it('switching methodology removes only the entries tagged with the old one: the hand-picked copy at 5 stays, the grant goes', () => {
        const forensic = recalculateCharacter(investigator('method_forensic', {
            level: 5, feats: [{ featId: 'battle-medicine', level: 5, source: 'skill', slotType: 'skill' }],
        }));
        const before = forensic.feats.filter(f => f.featId === 'battle-medicine').map(f => [f.level, f.grantedBy ?? null]);
        expect(before).toEqual([[5, null], [1, 'specialization:method_forensic']]);
        const empiricism = applyClassSpecializationSelection(forensic, 'method_empiricism');
        expect(empiricism.feats.filter(f => f.featId === 'battle-medicine').map(f => [f.level, f.grantedBy ?? null])).toEqual([[5, null]]);
        expect(empiricism.feats.some(f => f.featId === 'forensic-acumen')).toBe(false);
        expect(empiricism.feats.some(f => f.grantedBy === 'specialization:method_empiricism')).toBe(true);
    });

    it('does nothing without a specialization, with a multi-part one, or at another class', () => {
        const none = investigator('');
        expect(ensureSpecializationGrantedFeats(none)).toBe(none);
        const wizardLike = { ...investigator('method_esoterica'), classId: getClassIdByName('Fighter')! };
        expect(ensureSpecializationGrantedFeats(wizardLike)).toBe(wizardLike);
        const multi = { ...investigator('x'), classSpecializationId: ['method_esoterica', 'method_alchemy'] } as unknown as Character;
        expect(ensureSpecializationGrantedFeats(multi)).toBe(multi);
    });

    it('switching methodology still swaps the feats (builder mode keeps what the player owns)', () => {
        const esoterica = recalculateCharacter(investigator('method_esoterica'));
        const empiricism = applyClassSpecializationSelection(esoterica, 'method_empiricism');
        expect(ids(empiricism)).toEqual(["that's-odd"]);
    });
});

describe('Palatine Detective Dedication', () => {
    const withDedication = (level: number, featLevel = 2): Character => investigator('method_esoterica', {
        level, feats: [{ featId: 'palatine-detective-dedication', level: featLevel, source: 'class', slotType: 'class' }],
    });

    it('grants the Mystic Aegis action by its GrantItem rule, only from the feat level', () => {
        expect(getFeatGrantedActionNames(withDedication(2))).toEqual(new Set(['mystic aegis']));
        expect(getFeatGrantedActionNames(withDedication(1))).toEqual(new Set());
        expect(getActions().some(a => a.name === 'Mystic Aegis')).toBe(true);
    });

    it('adds +1 status to saves against mental effects as an optional roll modifier', () => {
        const ch = recalculateCharacter(withDedication(3));
        const will = getOptionalRollModifiers(ch, 'will').filter(m => m.source.includes('Palatine'));
        expect(will).toHaveLength(1);
        expect(will[0]).toMatchObject({ bonus: 1, bonusType: 'status' });
        // D2 supersedes the old assumption: the Dedication is automatic for an Esoterica L3 (not at L1, not for other methodologies)
        const palatine = (c: Character) => getOptionalRollModifiers(recalculateCharacter(c), 'will').some(m => m.source.includes('Palatine'));
        expect(palatine(investigator('method_esoterica'))).toBe(true);
        expect(palatine(investigator('method_esoterica', { level: 1 }))).toBe(false);
        expect(palatine(investigator('method_empiricism'))).toBe(false);
    });
});
