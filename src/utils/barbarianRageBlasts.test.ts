import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getRageBlasts, setRageBlastUsed } from './barbarianRageBlasts';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
// Slug veri del loader (con l'apostrofo); l'id di RageBlast ('dragons-rage-breath', 'spirits-wrath') e' un identificativo dell'app, non del talento
const DRAGONS_RAGE_BREATH_SLUG = 'dragon\'s-rage-breath';
const SPIRITS_WRATH_SLUG = 'spirit\'s-wrath';
const build = (spec: string, featId: string, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, level: 12, classSpecializationId: spec,
        abilityScores: { str: 18, dex: 12, con: 16, int: 10, wis: 10, cha: 10 },
        feats: [{ featId, level: 6, source: 'class', slotType: 'class' }],
        ...extra,
    } as Character);

describe('Barbarian rage blasts', () => {
    it("Dragon's Rage Breath: level d6, dragon type, class DC, manual use", () => {
        const c = build('instinct_dragon', DRAGONS_RAGE_BREATH_SLUG, { barbarianInstinctChoice: { dragonType: 'red' } });
        const [b] = getRageBlasts(c);
        expect(b).toMatchObject({ id: 'dragons-rage-breath', damage: '12d6', damageType: 'fire', used: false });
        expect(b.dc).toBeGreaterThan(20);
        expect(getRageBlasts(setRageBlastUsed(c, 'dragons-rage-breath', true))[0].used).toBe(true);
    });
    it('the blasts are found with the loader slug AND with the Foundry _id read from the data', () => {
        for (const [spec, slug] of [['instinct_dragon', DRAGONS_RAGE_BREATH_SLUG], ['instinct_spirit', SPIRITS_WRATH_SLUG]] as const) {
            const rawId = getFeatById(slug)?.rawId;
            expect(rawId, slug).toBeTruthy();
            expect(getRageBlasts(build(spec, slug)), slug).toHaveLength(1);
            expect(getRageBlasts(build(spec, rawId!)), rawId).toHaveLength(1);
        }
    });
    it('Dragon\'s Rage Breath and Spirit\'s Wrath have the rage trait: not available without Rage, available while raging', () => {
        for (const [spec, slug, extra] of [
            ['instinct_dragon', DRAGONS_RAGE_BREATH_SLUG, { barbarianInstinctChoice: { dragonType: 'red' } }],
            ['instinct_spirit', SPIRITS_WRATH_SLUG, {}],
        ] as const) {
            const calm = build(spec, slug, extra as Partial<Character>);
            const raging = { ...calm, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } as Character;
            expect(getRageBlasts(calm)[0].available, `${slug} without Rage`).toBe(false);
            expect(getRageBlasts(raging)[0].available, `${slug} raging`).toBe(true);
        }
    });
    it('Elemental Explosion: needs Rage, once per Rage', () => {
        const base = build('instinct_elemental', 'elemental-explosion', { barbarianInstinctChoice: { elementalElement: 'fire', elementalDamageType: 'fire' } });
        expect(getRageBlasts(base)[0]).toMatchObject({ damage: '12d8', damageType: 'fire', available: false });
        const raging = { ...base, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } as Character;
        expect(getRageBlasts(raging)[0].available).toBe(true);
        expect(getRageBlasts(setRageBlastUsed(raging, 'elemental-explosion', true))[0].used).toBe(true);
    });
    it("Spirit's Wrath: 4d8 + Con spirit, martial + Str + 2", () => {
        const [b] = getRageBlasts(build('instinct_spirit', SPIRITS_WRATH_SLUG));
        expect(b).toMatchObject({ kind: 'attack', damageType: 'spirit' });
        expect(b.damage).toMatch(/^4d8[+-]\d+$/);
        expect(b.attackBonus).toBeGreaterThanOrEqual(6);
    });
    describe("Spirit's Wrath applies the barbarian's status and circumstance modifiers", () => {
        const base = () => build('instinct_spirit', SPIRITS_WRATH_SLUG);
        const wrath = (c: Character) => getRageBlasts(c)[0];
        const buff = (selector: 'attack' | 'damage', type: 'status' | 'circumstance' | 'item', bonus: number) => ({ id: `b-${selector}-${type}-${bonus}`, name: 'x', selector, type, bonus });

        it('Heroism-style +1 status attack buff raises the attack by 1', () => {
            const c = base();
            expect(wrath({ ...c, buffs: [buff('attack', 'status', 1)] }).attackBonus).toBe(wrath(c).attackBonus! + 1);
        });
        it('Frightened 1 lowers the attack by 1, Enfeebled 2 by 2, they do not stack (status)', () => {
            const c = base();
            const at = wrath(c).attackBonus!;
            expect(wrath({ ...c, conditions: [{ id: 'frightened', value: 1 }] }).attackBonus).toBe(at - 1);
            expect(wrath({ ...c, conditions: [{ id: 'frightened', value: 1 }, { id: 'enfeebled', value: 2 }] }).attackBonus).toBe(at - 2);
        });
        it('Clumsy (Dex-based) does not touch the Str-based wisp attack', () => {
            const c = base();
            expect(wrath({ ...c, conditions: [{ id: 'clumsy', value: 2 }] }).attackBonus).toBe(wrath(c).attackBonus);
        });
        it('Courageous Anthem-style +1 status damage buff adds 1 to the damage', () => {
            const c = base();
            const flat = (s: string) => Number(s.replace('4d8', ''));
            expect(flat(wrath({ ...c, buffs: [buff('damage', 'status', 1)] }).damage)).toBe(flat(wrath(c).damage) + 1);
        });
        it('an item bonus on attack and damage has no effect', () => {
            const c = base();
            const w = wrath({ ...c, buffs: [buff('attack', 'item', 1), buff('damage', 'item', 2)] });
            expect(w.attackBonus).toBe(wrath(c).attackBonus);
            expect(w.damage).toBe(wrath(c).damage);
        });
        it('circumstance and status bonuses stack together, best of each type', () => {
            const c = base();
            const w = wrath({ ...c, buffs: [buff('attack', 'status', 1), buff('attack', 'status', 2), buff('attack', 'circumstance', 1)] });
            expect(w.attackBonus).toBe(wrath(c).attackBonus! + 3);
        });
    });
    it('nothing without the feat or the instinct', () => {
        expect(getRageBlasts(build('instinct_animal', DRAGONS_RAGE_BREATH_SLUG))).toEqual([]);
        expect(getRageBlasts({ ...build('instinct_dragon', DRAGONS_RAGE_BREATH_SLUG), feats: [] })).toEqual([]);
    });
});
