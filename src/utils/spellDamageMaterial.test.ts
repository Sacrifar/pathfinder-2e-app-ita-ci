import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { collectSituationalEffects } from './situationalEffects';
import { clearSpellDamageMaterial, getSpellDamageMaterial, spellDamageIsPhysical } from './spellDamageMaterial';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);
const withPick = (level: number, value?: string): Character => {
    const base = build(level, [feat("Golden Dragon's Bounty", 8), feat('Familiar Sage Dedication', 2)]);
    if (value === undefined) return base;
    const [p] = listFeatDailyPicks(base);
    return recalculateCharacter(setFeatDailyPick(base, p.featId, p.flag, value));
};

describe("Golden Dragon's Bounty: the chosen metal of the spell's physical damage", () => {
    it('offers cold iron and silver as a pick of the moment; adamantine only from level 14', () => {
        const at = (level: number) => listFeatDailyPicks(withPick(level))[0];
        expect(at(12)).toMatchObject({ kind: 'option', options: ['cold-iron', 'silver'] });
        expect(at(13).options).toEqual(['cold-iron', 'silver']);
        expect(at(14).options).toEqual(['cold-iron', 'silver', 'adamantine']);
    });

    it('the picked metal is the material of a spell that deals bludgeoning, piercing or slashing damage', () => {
        for (const m of ['cold-iron', 'silver'] as const) {
            expect(getSpellDamageMaterial(withPick(12, m), '2d6 piercing')).toBe(m);
            expect(getSpellDamageMaterial(withPick(12, m), '4d6 bludgeoning')).toBe(m);
            expect(getSpellDamageMaterial(withPick(12, m), '1d8 slashing')).toBe(m);
        }
        expect(getSpellDamageMaterial(withPick(14, 'adamantine'), '2d6 piercing')).toBe('adamantine');
    });

    it('no pick, a spell without physical damage, or no feat: no material', () => {
        expect(getSpellDamageMaterial(withPick(12), '2d6 piercing')).toBeUndefined();
        expect(getSpellDamageMaterial(withPick(12, 'silver'), '2d6 fire')).toBeUndefined();
        expect(getSpellDamageMaterial(withPick(12, 'silver'), undefined)).toBeUndefined();
        expect(getSpellDamageMaterial(build(12, []), '2d6 piercing')).toBeUndefined();
    });

    it('adamantine is not available below level 14: a pick stored at 14 is not read at 12 (kept, not applied)', () => {
        const ch = withPick(14, 'adamantine');
        expect(getSpellDamageMaterial(ch, '2d6 piercing')).toBe('adamantine');
        expect(getSpellDamageMaterial({ ...ch, level: 12 } as Character, '2d6 piercing')).toBeUndefined();
        expect(getSpellDamageMaterial({ ...ch, level: 14 } as Character, '2d6 piercing')).toBe('adamantine');
    });

    it('the feat below its level is not read', () => {
        expect(getSpellDamageMaterial({ ...withPick(12, 'silver'), level: 7 } as Character, '2d6 piercing')).toBeUndefined();
    });

    it('is a pick of the moment, never a permanent buff or a row in the situational list', () => {
        const ch = withPick(12, 'silver');
        expect((ch.buffs || []).filter(b => /golden/i.test(`${b.name} ${b.source}`))).toEqual([]);
        expect(collectSituationalEffects(ch).unresolved.filter(e => e.source.name === "Golden Dragon's Bounty")).toEqual([]);
    });

    it('recognizes physical damage in a formula', () => {
        expect(spellDamageIsPhysical('2d6 piercing')).toBe(true);
        expect(spellDamageIsPhysical('2d6 fire + 1d4 slashing')).toBe(true);
        expect(spellDamageIsPhysical('2d6 fire')).toBe(false);
        expect(spellDamageIsPhysical(undefined)).toBe(false);
    });

    it('the pick is spent by the spell that used it: after the cast the choice is empty and the next spell has no material', () => {
        const ch = withPick(12, 'silver');
        expect(getSpellDamageMaterial(ch, '2d6 piercing')).toBe('silver');
        const after = clearSpellDamageMaterial(ch);
        expect(listFeatDailyPicks(after)[0].value).toBeUndefined();
        expect(getSpellDamageMaterial(after, '2d6 piercing')).toBeUndefined();
        expect(after.feats.find(f => f.choiceMap)?.choiceMap).toEqual({});
        // the player can choose again for another spell
        const [p] = listFeatDailyPicks(after);
        expect(getSpellDamageMaterial(setFeatDailyPick(after, p.featId, p.flag, 'cold-iron'), '1d8 slashing')).toBe('cold-iron');
    });

    it('clearing with no pick (or without the feat) changes nothing', () => {
        const noPick = withPick(12);
        expect(clearSpellDamageMaterial(noPick)).toBe(noPick);
        const noFeat = build(12, []);
        expect(clearSpellDamageMaterial(noFeat)).toBe(noFeat);
    });

    it('a pick on a feat above the character level is not spent (builder-mode: kept)', () => {
        const ch = { ...withPick(12, 'silver'), level: 7 } as Character;
        expect(clearSpellDamageMaterial(ch)).toBe(ch);
    });
});
