import { describe, it, expect, beforeEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getArmor } from '../data/pf2e-loader';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getOptionalRollModifiers } from '../utils/situationalEffects';
import { setSituationToggle } from '../utils/situationalToggles';
import { getFeatSkillGrantByName } from './featSkillGrants';
import { getHeavyArmorBulkReduction } from '../utils/equipmentRules';

const fighter = classes.find(c => c.name === 'Fighter')!;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
let base: Character;
const build = (extra: Partial<Character> = {}): Character => recalculateCharacter({ ...base, ...extra } as Character);

beforeEach(() => {
    base = { ...createEmptyCharacter(), classId: fighter.id, level: 8, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character;
});

describe('feat supplement rules (Batch 11.2)', () => {
    it('Visual Fidelity grants darkvision, level-gated', () => {
        expect(build({ feats: [feat('Visual Fidelity', 6)], level: 8 }).senses).toContain('darkvision');
        expect(build({ feats: [feat('Visual Fidelity', 6)], level: 4 }).senses).not.toContain('darkvision');
    });

    it('Sense Holiness adds a vague 120 ft sense', () => {
        const ch = build({ feats: [feat('Sense Holiness', 8)] });
        expect(ch.senseDetails?.find(s => s.type === 'holiness')).toMatchObject({ acuity: 'vague', range: 120 });
    });

    it('Tongue of Sun and Moon grants every spoken language', () => {
        const ch = build({ feats: [feat('Tongue of Sun and Moon', 14)], level: 14 });
        expect(ch.languages).toEqual(expect.arrayContaining(['Common', 'Draconic', 'Aklo', 'Thalassic']));
        expect(build({ level: 14 }).languages).not.toContain('Aklo');
    });

    it('Raise a Tome: +2 AC only with its toggle on', () => {
        const off = build({ feats: [feat('Raise a Tome', 1)] });
        expect(off.buffs.some(b => b.selector === 'ac' && b.source?.includes('Raise a Tome'))).toBe(false);
        const on = build(setSituationToggle(off, 'self:effect:raise-a-tome', true));
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Raise a Tome'))?.bonus).toBe(2);
        expect(getOptionalRollModifiers(on, 'skill-arcana').some(m => m.bonus === 1 && m.conditions.includes('action:recall-knowledge'))).toBe(true);
        expect(getOptionalRollModifiers(off, 'skill-arcana').some(m => m.conditions.includes('action:recall-knowledge') && m.bonus === 1)).toBe(false);
    });

    it('Spell Parry: +1 AC with the toggle, +1 to saves only against spells (optional modifier)', () => {
        const off = build({ feats: [feat('Spell Parry', 2)] });
        expect(off.buffs.some(b => b.selector === 'ac' && b.source?.includes('Spell Parry'))).toBe(false);
        const on = build(setSituationToggle(off, 'self:effect:spell-parry', true));
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Spell Parry'))?.bonus).toBe(1);
        expect(getOptionalRollModifiers(on, 'will').some(m => m.bonus === 1 && m.conditions.includes('origin:action:cast-a-spell'))).toBe(true);
        expect(getOptionalRollModifiers(off, 'will').some(m => m.conditions.includes('origin:action:cast-a-spell'))).toBe(false);
    });

    it('Spirit Sheath: Stealth +2 only as an optional roll modifier', () => {
        const ch = build({ feats: [feat('Spirit Sheath', 2)] });
        expect(ch.buffs.some(b => b.source?.includes('Spirit Sheath'))).toBe(false);
        expect(getOptionalRollModifiers(ch, 'skill-stealth').map(m => m.bonus)).toContain(2);
    });

    it('Armored Regiment Training reduces heavy armor Bulk', () => {
        expect(getHeavyArmorBulkReduction(build())).toBe(0);
        expect(getHeavyArmorBulkReduction(build({ feats: [feat('Armored Regiment Training', 1)] }))).toBe(1);
        expect(getArmor().some(a => a.category === 'heavy')).toBe(true);
    });

    it('Arcane Evolution is a trained-skill grant (featSkillGrants)', () => {
        expect(getFeatSkillGrantByName('Arcane Evolution')?.steps[0]).toMatchObject({ rank: 'trained' });
    });

    it('Champion Smite: manual toggles, the highest status bonus to damage wins', () => {
        const off = build({ feats: [feat('Smite', 6)] });
        expect(off.buffs.some(b => b.selector === 'damage' && b.source?.includes('Smite'))).toBe(false);
        const on = build(setSituationToggle(off, 'self:effect:smite', true));
        expect(on.buffs.find(b => b.selector === 'damage' && b.source?.includes('Smite'))?.bonus).toBe(3);
    });

    it('Champion Enforce Oath: +1 AC vs the sworn enemy, -1 vs the others, each its own toggle', () => {
        const off = build({ feats: [feat('Enforce Oath', 12)], level: 12 });
        const acOff = off.buffs.filter(b => b.selector === 'ac' && b.source?.includes('Enforce Oath'));
        expect(acOff.length).toBe(0);
        const on = build(setSituationToggle(off, 'self:effect:enforce-oath', true));
        expect(on.buffs.find(b => b.selector === 'ac' && b.source?.includes('Enforce Oath'))?.bonus).toBe(1);
        const others = build(setSituationToggle(off, 'self:effect:enforce-oath-others', true));
        expect(others.buffs.find(b => b.selector === 'ac' && b.source?.includes('Enforce Oath'))?.bonus).toBe(-1);
    });
});
