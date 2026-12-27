import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, ancestries } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { listOptionalRollModifiers } from './situationalEffects';
import { getInexorableIronTempHp, gainInexorableIronTempHp } from './magusHybridStudy';

const classId = classes.find(c => c.name === 'Magus')!.id;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const build = (study: string, level: number, extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId, level, ancestryId: ancestries[0].id, classSpecializationId: study, ...extra } as Character);
const toggle = (c: Character, atom: string, on = true) => recalculateCharacter(setSituationToggle(c, atom, on));

describe('Magus Arcane Cascade and hybrid studies', () => {
    it('Arcane Cascade gives resistance to spell damage equal to the extra damage, only in the stance', () => {
        const off = build('study_starlit_span', 7);
        expect(off.resistances.some(r => /spell/.test(r.type))).toBe(false);
        const on = toggle(off, 'self:effect:arcane-cascade');
        const res = on.resistances.find(r => /spell/.test(r.type));
        expect(res?.value).toBe(2);
        expect(toggle(build('study_starlit_span', 15), 'self:effect:arcane-cascade').resistances.find(r => /spell/.test(r.type))?.value).toBe(3);
    });

    it('Laughing Shadow: +10 ft Speed unarmored in the stance, nothing outside it', () => {
        const off = build('study_laughing_shadow', 1);
        const on = toggle(off, 'self:effect:arcane-cascade');
        expect(on.speed.land - off.speed.land).toBe(10);
    });

    it('Laughing Shadow: 3/5/7 extra damage is an optional modifier (off-guard + free hand), not always on', () => {
        const on = toggle(build('study_laughing_shadow', 7), 'self:effect:arcane-cascade');
        const rapier = weapon('Rapier');
        // base 2 at level 7 always; the upgrade to 5 needs the target and the free hand
        expect(getClassFeatureStrikeDamage(on, rapier).flat.map(f => f.value)).toEqual([2]);
        // the free hand follows the weapons and shield held (handsFree.ts): empty hands, the upgrade is offered
        expect(getClassFeatureStrikeDamage(on, rapier).optional.map(o => o.bonus)).toContain(3);
        // no hand free (a two-handed weapon wielded in two hands): not even offered
        const greatsword = weapon('Greatsword');
        const twoHands = { ...on, equipment: [{ id: greatsword.id, instanceId: 'gs', name: greatsword.name, bulk: 2, wielded: { hands: 2 } }] } as Character;
        expect(getClassFeatureStrikeDamage(recalculateCharacter(twoHands), rapier).optional).toEqual([]);
        // an object in the free hand (the "object in hand" toggle, −1 free hand): one-handed rapier + object = no hand free; off again, the +3 is back
        const withRapier = { ...on, equipment: [{ id: rapier.id, instanceId: 'rp', name: rapier.name, bulk: 1, wielded: { hands: 1 } }] } as Character;
        expect(getClassFeatureStrikeDamage(recalculateCharacter(withRapier), rapier).optional.map(o => o.bonus)).toContain(3);
        const held = toggle(withRapier, 'held-object');
        expect(getClassFeatureStrikeDamage(held, rapier).optional).toEqual([]);
        expect(getClassFeatureStrikeDamage(toggle(held, 'held-object', false), rapier).optional.map(o => o.bonus)).toContain(3);
    });

    it('Aloof Firmament and Twofold Tine raise the Cascade damage only with their toggle', () => {
        const aloof = toggle(build('study_aloof_firmament', 1), 'self:effect:arcane-cascade');
        const rapier = weapon('Rapier');
        expect(getClassFeatureStrikeDamage(aloof, rapier).flat.map(f => f.value)).toEqual([1]);
        // the free hand comes from the equipment (no weapon wielded: both hands free); only the leap is ticked
        const leapt = toggle(aloof, 'self:effect:aloof-firmament-leap');
        expect(getClassFeatureStrikeDamage(leapt, rapier).flat.map(f => f.value).reduce((a, b) => a + b, 0)).toBe(4);
        const tine = toggle(build('study_twofold_tine', 7), 'self:effect:arcane-cascade');
        expect(getClassFeatureStrikeDamage(tine, rapier).flat.map(f => f.value).reduce((a, b) => a + b, 0)).toBe(2);
        const intens = toggle(tine, 'self:effect:twofold-tine-intensified');
        expect(getClassFeatureStrikeDamage(intens, rapier).flat.map(f => f.value).reduce((a, b) => a + b, 0)).toBe(4);
    });

    it('Sparkling Targe: shield bonus to saves against magic is an optional modifier with the shield raised', () => {
        const base = build('study_sparkling_targe', 1, { shieldState: { currentHp: 20, raised: true } } as Partial<Character>);
        const on = toggle(base, 'self:effect:arcane-cascade');
        const mods = listOptionalRollModifiers(on);
        expect(mods.some(m => m.bonus === 2 && m.bonusType === 'circumstance' && m.conditions.includes('defend-against-magic') && m.selectors.includes('all-saves'))).toBe(true);
        expect(listOptionalRollModifiers(build('study_sparkling_targe', 1, { shieldState: { currentHp: 20, raised: true } } as Partial<Character>)).some(m => /sparkling/i.test(m.id + m.name))).toBe(false);
    });

    it('Inexorable Iron: temporary HP = half level (min 1), not stacking; other studies none', () => {
        expect(getInexorableIronTempHp(build('study_inexorable_iron', 1))).toBe(1);
        const c = build('study_inexorable_iron', 7);
        expect(getInexorableIronTempHp(c)).toBe(3);
        expect(gainInexorableIronTempHp(c).hitPoints.temporary).toBe(3);
        const more = { ...c, hitPoints: { ...c.hitPoints, temporary: 5 } } as Character;
        expect(gainInexorableIronTempHp(more).hitPoints.temporary).toBe(5);
        expect(getInexorableIronTempHp(build('study_starlit_span', 7))).toBe(0);
    });
});
