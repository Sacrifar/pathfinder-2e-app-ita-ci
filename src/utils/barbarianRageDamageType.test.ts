import { describe, it, expect } from 'vitest';
import { classes, getWeapons } from '../data';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { calculateWeaponDamage, getWeaponDamageParts } from './pf2e-math';
import { getStrikeOtherTypeFlat, formatTypedDamageNote } from './classFeatureStrikes';
import { getRageStrikeOtherTypeFlat } from './barbarianRage';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const sword = getWeapons().find(w => w.name === 'Longsword')!;
const item = { id: sword.id, name: sword.name, bulk: 1 } as never;
const build = (instinct: string, level: number, extra: Partial<Character> = {}) =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, level, classSpecializationId: `instinct_${instinct}`,
        activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
        ...extra,
    } as Character);
const inline = (c: Character) => formatDamageInline(calculateDamageBreakdown(c, sword, false, item, []), []);
const rage = (c: Character, on: boolean) => ({ ...c, activeRage: { ...c.activeRage!, instinctEmpowered: on } }) as Character;

describe('Rage damage type in the damage line', () => {
    it('spirit rage: bonus listed as spirit damage, and NOT in the roll total (a value of its own: lotto H1)', () => {
        const off = build('spirit', 3);
        const on = rage(off, true);
        expect(inline(off)).not.toMatch(/spirit/);
        expect(inline(on)).toMatch(/\+3 spirit$/);
        expect(getRageStrikeOtherTypeFlat(on, { isRanged: false, isThrown: false, isAgile: false }, 'slashing'))
            .toEqual([{ damageType: 'spirit', value: 3 }]);
        // Lotto H1 (old expectation: «total modifier differs by exactly 3 - 2», the spirit bonus was summed into the total): resistances, weaknesses and immunities work per damage
        // type (Player Core, «Damage Rolls»), so the spirit Rage is no longer in the slashing total: the modifier loses the whole Rage (-2) and the +3 spirit is reported apart (`typedOther`)
        const mod = (c: Character) => Number(calculateWeaponDamage(c, sword).split('+')[1] ?? 0);
        expect(mod(on) - mod(off)).toBe(-2);
        expect(getWeaponDamageParts(on, sword)!.typedOther).toEqual([{ damageType: 'spirit', value: 3 }]);
    });
    it('draconic rage with a red dragon: +4 fire; without dragon choice: weapon type', () => {
        const on = rage(build('dragon', 3, { barbarianInstinctChoice: { dragonType: 'red' } }), true);
        expect(inline(on)).toMatch(/\+4 fire$/);
        expect(inline(rage(build('dragon', 3), true))).not.toMatch(/fire/);
    });
    it('elemental rage: +4 chosen type, always on', () => {
        const c = build('elemental', 3, { barbarianInstinctChoice: { elementalElement: 'water', elementalDamageType: 'cold' } });
        expect(inline(c)).toMatch(/\+4 cold$/);
    });
    it('agile weapon halves the typed bonus', () => {
        const c = build('elemental', 3, { barbarianInstinctChoice: { elementalElement: 'fire' } });
        expect(getRageStrikeOtherTypeFlat(c, { isRanged: false, isThrown: false, isAgile: true }, 'piercing'))
            .toEqual([{ damageType: 'fire', value: 2 }]);
    });
    it('roll note lists the typed Rage bonus apart and doubles it on a critical', () => {
        const c = build('elemental', 3, { barbarianInstinctChoice: { elementalElement: 'fire' } });
        const extra = getStrikeOtherTypeFlat(c, sword, sword.damageType);
        expect(extra).toEqual([{ damageType: 'fire', value: 4 }]);
        expect(formatTypedDamageNote(extra, false)).toBe('+4 fire');
        expect(formatTypedDamageNote(extra, true)).toBe('+8 fire');
        expect(getStrikeOtherTypeFlat(build('fury', 3), sword, sword.damageType)).toEqual([]);
    });
});
