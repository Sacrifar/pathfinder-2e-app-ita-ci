import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem, WeaponRunes } from '../types';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { applyBaseRunesToEquipment, getArmorBaseRunes, getShieldBaseRunes, getWeaponBaseRunes, withBaseRunes } from './baseRunes';
import { recalculateCharacter } from './characterRecalculator';
import { calculateDamageBreakdown } from './damageBreakdown';
import { calculateACWithABP, calculateWeaponAttack } from './pf2e-math';
import { getEquippedArmorDisplayName } from './armorName';
import { getEquippedWeaponDisplayName } from './weaponName';
import { getItemUnitPriceGp } from './sellItems';
import { equipArmorFromInventory, equipShieldFromInventory } from './defenseEquip';
import { getEquippedShieldDisplayName } from './shieldName';
import { getShieldStatsWithReinforcing } from '../data/shieldRunes';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const armor = (name: string) => getArmor().find(a => a.name === name)!;

const bludgeon = weapon('Blood Red Bludgeon');
const callooh = weapon('Callooh Callay');
const aerekostes = weapon('Aerekostes');
const jacket = armor("Percher's Jacket");
const tulgey = armor('Tulgey Wood Breastplate');
const tulgeyGreater = armor('Tulgey Wood Breastplate (Greater)');

const entry = (item: { id: string; name: string; bulk: number }, extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: item.id, name: item.name, bulk: item.bulk, invested: false, worn: false, ...extra });

function fighter(equipment: EquippedItem[], extra: Partial<Character> = {}): Character {
    return {
        ...createEmptyCharacter(), level: 5,
        abilityScores: { str: 16, dex: 14, con: 12, int: 10, wis: 10, cha: 10 },
        equipment,
        ...extra,
    } as unknown as Character;
}

describe('runes built into specific items: data', () => {
    it('reads the Foundry system.runes of specific weapons', () => {
        expect(getWeaponBaseRunes(bludgeon.id)).toEqual({ potencyRune: 1, strikingRune: 'striking' });
        expect(getWeaponBaseRunes(callooh.id)).toEqual({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['vorpal'] });
        expect(getWeaponBaseRunes(aerekostes.id)).toEqual({ potencyRune: 1, strikingRune: 'striking', propertyRunes: ['shifting'] });
        expect(getWeaponBaseRunes(weapon('Fungicidal Hatchet').id)).toMatchObject({ potencyRune: 1, strikingRune: 'striking' });
    });

    it('reads the Foundry system.runes of specific armor', () => {
        expect(getArmorBaseRunes(jacket.id)).toEqual({ potencyRune: 1 });
        expect(getArmorBaseRunes(tulgey.id)).toEqual({ potencyRune: 1 });
        expect(getArmorBaseRunes(tulgeyGreater.id)).toEqual({ potencyRune: 2, resilientRune: 1 });
    });

    it('leaves plain weapons and armor without built-in runes', () => {
        expect(getWeaponBaseRunes(weapon('Longsword').id)).toBeUndefined();
        expect(getArmorBaseRunes(armor('Chain Mail').id)).toBeUndefined();
    });

    it('maps "greaterX" property rune ids onto the app tables ("xGreater")', () => {
        const withGreater = getWeapons().filter(w => w.baseRunes?.propertyRunes?.some(r => /Greater$/.test(r)));
        expect(withGreater.length).toBeGreaterThan(0);
        expect(getWeapons().some(w => w.baseRunes?.propertyRunes?.some(r => /^greater[A-Z]/.test(r)))).toBe(false);
    });
});

describe('withBaseRunes', () => {
    it('merges the built-in runes into a new entry and flags it', () => {
        const merged = withBaseRunes(entry(callooh));
        expect(merged.runes).toEqual({ potencyRune: 3, strikingRune: 'majorStriking', propertyRunes: ['vorpal'] });
        expect(merged.baseRunesApplied).toBe(true);
        expect(withBaseRunes(merged)).toBe(merged);
    });

    it('does not double runes the player already etched by hand', () => {
        const manual = entry(bludgeon, { runes: { potencyRune: 1, strikingRune: 'striking' } });
        expect(withBaseRunes(manual).runes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
        // a better hand-made rune wins; extra property runes are kept next to the built-in ones
        const better = entry(aerekostes, { runes: { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming', 'shifting'] } });
        expect(withBaseRunes(better).runes).toEqual({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['shifting', 'flaming'] });
    });

    it('applies to armor (potency and resilient) without touching plain items', () => {
        expect(withBaseRunes(entry(tulgeyGreater)).runes).toEqual({ potencyRune: 2, resilientRune: 1 });
        const plain = entry(armor('Chain Mail'));
        expect(withBaseRunes(plain)).toBe(plain);
    });

    it('respects a later manual change once the entry is flagged', () => {
        const flagged = { ...withBaseRunes(entry(jacket)), runes: undefined };
        expect(withBaseRunes(flagged).runes).toBeUndefined();
    });

    it('returns the same array when nothing changes', () => {
        const list = [entry(weapon('Longsword'))];
        expect(applyBaseRunesToEquipment(list)).toBe(list);
    });
});

describe('weapons with built-in runes', () => {
    it.each([
        ['Blood Red Bludgeon', bludgeon, 1, 2],
        ['Callooh Callay', callooh, 3, 4],
        ['Fungicidal Hatchet', weapon('Fungicidal Hatchet'), 1, 2],
    ])('%s: attack, dice and name come from its runes', (_name, w, potency, diceCount) => {
        const item = withBaseRunes(entry(w, { wielded: { hands: 1 } }));
        const character = fighter([item]);
        const without = calculateWeaponAttack(fighter([entry(w)]), w, { runes: entry(w).runes as WeaponRunes | undefined })[0];
        const attack = calculateWeaponAttack(character, w, { runes: item.runes as WeaponRunes | undefined })[0];
        expect(attack).toBe(without + potency);
        const dice = calculateDamageBreakdown(character, w, false, item).total;
        const base = Number(w.damage.split('d')[0]);
        expect(dice).toContain(`${base + diceCount - 1}d`);
        // the specific item keeps its own name: no "+1 Striking" prefix
        expect(getEquippedWeaponDisplayName(item, w.name)).toBe(w.name);
    });

    it('the recalculation merges the runes into a saved sheet that has the item without them (once)', () => {
        const saved = fighter([entry(bludgeon, { wielded: { hands: 1 } })]);
        const result = recalculateCharacter(saved);
        expect(result.equipment![0].runes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
        expect(recalculateCharacter(result).equipment![0].runes).toEqual({ potencyRune: 1, strikingRune: 'striking' });
    });

    it('extra runes etched on top of the built-in ones still show in the name', () => {
        const item = withBaseRunes(entry(aerekostes, { runes: { propertyRunes: ['flaming'] } }));
        expect(getEquippedWeaponDisplayName(item, aerekostes.name)).toBe(`Flaming ${aerekostes.name}`);
    });

    it('the sale price does not count the built-in runes twice', () => {
        const plain = getItemUnitPriceGp(entry(bludgeon));
        expect(getItemUnitPriceGp(withBaseRunes(entry(bludgeon)))).toBe(plain);
        expect(getItemUnitPriceGp(withBaseRunes(entry(bludgeon, { runes: { potencyRune: 1, strikingRune: 'striking' } })))).toBe(plain);
    });
});

describe('armor with built-in runes', () => {
    const wearing = (a: typeof jacket, withRunes: boolean): Character => {
        const e = entry(a);
        return fighter([withRunes ? withBaseRunes(e) : e], {
            equippedArmor: a.id,
            armorClass: { acBonus: a.acBonus, itemBonus: 0, dexCap: a.dexCap, proficiency: 'trained' },
        } as Partial<Character>);
    };

    it.each([[jacket], [tulgey]])('%s: +1 potency to AC and a plain name', (a) => {
        const base = calculateACWithABP(wearing(a, false));
        expect(calculateACWithABP(wearing(a, true))).toBe(base + 1);
        expect(getEquippedArmorDisplayName(withBaseRunes(entry(a)), a.name)).toBe(a.name);
    });

    it('equipping from the Defense browser creates the entry with the runes when the armor was never in the inventory', () => {
        const equipped = equipArmorFromInventory(fighter([]), jacket);
        expect(equipped.equipment).toHaveLength(1);
        expect(equipped.equippedArmorInstanceId).toBe(equipped.equipment![0].instanceId);
        expect(equipped.equipment![0].runes).toEqual({ potencyRune: 1 });
    });

    it('does not create an entry for a plain armor', () => {
        expect(equipArmorFromInventory(fighter([]), armor('Chain Mail')).equipment).toHaveLength(0);
    });
});

describe('shield with a built-in reinforcing rune', () => {
    const shieldNamed = (name: string) => getShields().find(s => s.name === name)!;
    const dragon = shieldNamed('Dragon Shield');
    const lesserEnergized = shieldNamed('Energized Shield (Lesser)');
    const steel = shieldNamed('Steel Shield');
    const shieldEntry = (s: { id: string; name: string }, extra: Partial<EquippedItem> = {}): EquippedItem =>
        ({ id: s.id, instanceId: `i-${s.id}`, name: s.name, bulk: 1, invested: false, worn: false, ...extra });

    it('reads system.runes.reinforcing of specific shields and ignores plain ones', () => {
        expect(getShieldBaseRunes(dragon.id)).toEqual({ reinforcingRune: 3 });
        expect(getShieldBaseRunes(lesserEnergized.id)).toEqual({ reinforcingRune: 1 });
        expect(getShieldBaseRunes(steel.id)).toBeUndefined();
    });

    it('merges the rune into the entry once and keeps the shield name plain', () => {
        const merged = withBaseRunes(shieldEntry(dragon));
        expect(merged.runes).toEqual({ reinforcingRune: 3 });
        expect(merged.baseRunesApplied).toBe(true);
        expect(withBaseRunes(merged)).toBe(merged);
        expect(getEquippedShieldDisplayName(merged, dragon.name)).toBe(dragon.name);
    });

    it('never doubles a rune etched by hand: max of the two, and a higher one shows in the name', () => {
        expect(withBaseRunes(shieldEntry(dragon, { runes: { reinforcingRune: 3 } })).runes).toEqual({ reinforcingRune: 3 });
        const higher = withBaseRunes(shieldEntry(dragon, { runes: { reinforcingRune: 5, propertyRunes: ['arrowCatching'] } as never }));
        expect((higher.runes as { reinforcingRune?: number }).reinforcingRune).toBe(5);
        // il grado della runa per esteso, mai «+5» (decisione dell'utente 2026-11-27)
        expect(getEquippedShieldDisplayName(higher, dragon.name)).toContain(`${dragon.name} (Major Reinforcing)`);
        expect(getEquippedShieldDisplayName(higher, dragon.name)).not.toContain('+5');
        const lower = withBaseRunes(shieldEntry(dragon, { runes: { reinforcingRune: 1 } }));
        expect((lower.runes as { reinforcingRune?: number }).reinforcingRune).toBe(3);
    });

    it('a plain shield and a flagged entry come back unchanged', () => {
        const plainEntry = shieldEntry(steel);
        expect(withBaseRunes(plainEntry)).toBe(plainEntry);
        const flagged = shieldEntry(dragon, { baseRunesApplied: true, runes: {} });
        expect(withBaseRunes(flagged)).toBe(flagged);
    });

    it('raises Hardness and HP with the built-in rune (Dragon Shield: steel 5/20 + moderate reinforcing)', () => {
        const merged = withBaseRunes(shieldEntry(dragon));
        const withoutRune = getShieldStatsWithReinforcing(dragon.hardness, dragon.maxHp, 0);
        const withRune = getShieldStatsWithReinforcing(dragon.hardness, dragon.maxHp, (merged.runes as { reinforcingRune: number }).reinforcingRune);
        expect(withRune.hardness).toBeGreaterThan(withoutRune.hardness);
        expect(withRune.maxHP).toBeGreaterThan(withoutRune.maxHP);
        const equipped = equipShieldFromInventory(fighter([merged]), dragon, merged.instanceId);
        expect(equipped.shieldState?.currentHp).toBe(withRune.maxHP);
    });

    it('the sale price does not charge the built-in rune twice', () => {
        const plain = getItemUnitPriceGp(shieldEntry(dragon));
        expect(getItemUnitPriceGp(withBaseRunes(shieldEntry(dragon)))).toBe(plain);
    });

    it('a saved character gets the rune at the first recalculation; a full-HP shield stays full', () => {
        const stats = getShieldStatsWithReinforcing(dragon.hardness, dragon.maxHp, 3);
        const saved = fighter([shieldEntry(dragon)], {
            equippedShield: dragon.id, equippedShieldInstanceId: `i-${dragon.id}`,
            shieldState: { currentHp: dragon.maxHp, raised: false },
        } as Partial<Character>);
        const next = recalculateCharacter(saved);
        expect((next.equipment![0].runes as { reinforcingRune?: number }).reinforcingRune).toBe(3);
        expect(next.shieldState?.currentHp).toBe(stats.maxHP);
        // an equally saved but damaged shield keeps its damage
        const damaged = recalculateCharacter({ ...saved, shieldState: { currentHp: 7, raised: false } } as Character);
        expect(damaged.shieldState?.currentHp).toBe(7);
        // and a second recalculation changes nothing
        expect(recalculateCharacter(next).equipment).toEqual(next.equipment);
    });

    it('stowed shield at full HP: the saved HP follows the new maximum', () => {
        const stats = getShieldStatsWithReinforcing(dragon.hardness, dragon.maxHp, 3);
        const next = recalculateCharacter(fighter([shieldEntry(dragon, { customization: { currentHP: dragon.maxHp } })]));
        expect((next.equipment![0].customization as { currentHP?: number }).currentHP).toBe(stats.maxHP);
    });
});
