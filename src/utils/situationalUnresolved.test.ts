import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';

const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const item = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const g = getGear().find(x => x.name === name)!;
    return { id: g.id, name: g.name, bulk: 0, worn: true, ...extra };
};
// Con 16 (+3): Human free boost, background boost, free boost
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: fighter.id, level: 5, ancestryId: human,
        abilityBoosts: { ancestry: ['con', 'int'], background: ['con', 'str'], class: 'str', free: ['str', 'con', 'wis', 'dex'], levelUp: {} },
        ...extra,
    } as Character);

describe('hp-percent from the sheet (Petrified Skin)', () => {
    const feats = [{ ...feat('Petrified Skin', 1), source: 'general' as const }];

    it('physical resistance equal to Con modifier only below half the Hit Points', () => {
        const full = build({ feats });
        const conMod = Math.floor((full.abilityScores.con - 10) / 2);
        expect(conMod).toBeGreaterThan(0);
        expect(full.resistances.filter(r => r.type === 'physical')).toEqual([]);

        const half = recalculateCharacter({ ...full, hitPoints: { ...full.hitPoints, current: Math.floor(full.hitPoints.max / 2) } });
        expect(half.resistances.filter(r => r.type === 'physical')).toEqual([]); // exactly 50%: "less than 50"

        const hurt = recalculateCharacter({ ...full, hitPoints: { ...full.hitPoints, current: Math.floor(full.hitPoints.max / 2) - 1 } });
        const physical = hurt.resistances.filter(r => r.type === 'physical');
        expect(physical).toHaveLength(1);
        expect(physical[0]).toMatchObject({ value: conMod, exceptions: ['adamantine'], origin: 'derived' });
        expect(physical[0].conditional).toBeFalsy();
    });

    it('is not decidable (and so conditional) while the maximum is unknown', () => {
        const facts = buildSheetFacts({ ...createEmptyCharacter(), level: 1 } as Character);
        expect(facts.hpPercent).toBeUndefined();
        expect(evaluateSheetPredicate([{ lt: ['hp-percent', 50] }], facts)).toBe('conditional');
        expect(evaluateSheetPredicate([{ lt: ['hp-percent', 50] }], { ...facts, hpPercent: 10 })).toBe('pass');
        expect(evaluateSheetPredicate([{ lt: ['hp-percent', 50] }], { ...facts, hpPercent: 50 })).toBe('fail');
    });
});

describe('unresolved effects: listed with a manual confirmation', () => {
    const clasp = () => build({ equipment: [item("Swarmeater's Clasp", { invested: true })] });
    const claspEffect = (ch: Character) => collectSituationalEffects(ch).unresolved.find(e => e.source.name === "Swarmeater's Clasp");

    it("Swarmeater's Clasp (resistance vs. swarms) is listed, off by default and not in the totals", () => {
        const ch = clasp();
        const e = claspEffect(ch);
        expect(e).toBeDefined();
        expect(e).toMatchObject({ kind: 'resistance', type: 'physical', value: 10, confirmed: false });
        expect(e!.manualKey).toMatch(/^rule:/);
        expect(ch.resistances.filter(r => r.type === 'physical').every(r => r.conditional)).toBe(true);
    });

    it('ticking it applies the resistance as a normal derived entry; unticking removes it again', () => {
        const key = claspEffect(clasp())!.manualKey!;
        const on = recalculateCharacter(setSituationToggle(clasp(), key, true));
        const entries = on.resistances.filter(r => r.type === 'physical');
        expect(entries).toHaveLength(1);
        expect(entries[0]).toMatchObject({ value: 10, origin: 'derived' });
        expect(entries[0].conditional).toBeFalsy();
        // Still listed (ticked), so the player can untick it
        expect(claspEffect(on)).toMatchObject({ confirmed: true, manualKey: key });

        const off = recalculateCharacter(setSituationToggle(on, key, false));
        expect(off.resistances.filter(r => r.type === 'physical').every(r => r.conditional)).toBe(true);
        expect(claspEffect(off)).toMatchObject({ confirmed: false });
    });

    it('a confirmation of an item that is no longer there is inert', () => {
        const key = claspEffect(clasp())!.manualKey!;
        const without = recalculateCharacter({ ...setSituationToggle(clasp(), key, true), equipment: [] });
        expect(without.resistances.filter(r => r.type === 'physical')).toEqual([]);
    });
});
