import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getFeats, getShields } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getArmorClassBreakdown } from './armorClassBreakdown';
import { calculateACWithABP } from './pf2e-math';
import { getEnhancedArmorName } from './armorName';

const armor = getArmor().find(a => a.name === 'Chain Mail')!;

function wearer(extra: Partial<Character> = {}, customization?: Record<string, unknown>, runes?: Record<string, unknown>): Character {
    return {
        ...createEmptyCharacter(), level: 5,
        abilityScores: { str: 14, dex: 18, con: 10, int: 10, wis: 10, cha: 10 },
        armorClass: { acBonus: armor.acBonus, itemBonus: 0, dexCap: armor.dexCap, proficiency: 'trained' },
        equippedArmor: armor.id,
        equipment: [{ id: armor.id, name: armor.name, bulk: armor.bulk, runes, customization } as never],
        ...extra,
    } as unknown as Character;
}

describe('armor class breakdown', () => {
    it('matches calculateACWithABP for the saved state (no conditions)', () => {
        const character = wearer({}, undefined, { potencyRune: 1 });
        const b = getArmorClassBreakdown(character, armor, { potencyRune: 1 });
        expect(b.total).toBe(calculateACWithABP(character));
        expect(b.dex).toBe(Math.min(4, armor.dexCap));
        expect(b.armorBonus).toBe(armor.acBonus);
    });

    it('previews the manual bonus and the Dex cap override typed in the form', () => {
        const character = wearer();
        const base = getArmorClassBreakdown(character, armor, {});
        const preview = getArmorClassBreakdown(character, armor, { bonusAC: 2, dexCapOverride: 4 });
        expect(preview.dex).toBe(4);
        expect(preview.total).toBe(base.total - base.dex + 4 + 2);
    });

    it('adds the raised shield bonus only as a separate total', () => {
        const shield = getShields()[0];
        const b = getArmorClassBreakdown(wearer({ equippedShield: shield.id }), armor, {});
        expect(b.shieldBonus).toBe(shield.acBonus || 2);
        expect(b.totalWithShield).toBe(b.total + b.shieldBonus!);
        expect(getArmorClassBreakdown(wearer(), armor, {}).totalWithShield).toBeUndefined();
    });
});

describe('granted armor with an ItemAlteration (Reinforced Chassis)', () => {
    it('Reinforced Chassis L5: the summary uses the altered +4 and matches the sheet AC', () => {
        const chassis = getArmor().find(a => a.name === 'Reinforced Chassis')!;
        const feat = getFeats().find(f => f.name === 'Reinforced Chassis')!;
        const ch = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5,
            ancestryId: ancestries.find(a => a.name === 'Automaton')!.id,
            feats: [{ featId: feat.id, level: 1, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        expect(ch.equippedArmor).toBe(chassis.id);
        expect(chassis.acBonus).toBe(3);
        expect(ch.armorClass.acBonus).toBe(4);
        const b = getArmorClassBreakdown(ch, chassis, {});
        expect(b.armorBonus).toBe(4);
        // a different armor previewed in the modal keeps its own bonus
        const leather = getArmor().find(a => a.name === 'Leather Armor')!;
        expect(getArmorClassBreakdown(ch, leather, {}).armorBonus).toBe(leather.acBonus);
    });
});

describe('manual armor bonus in the sheet AC', () => {
    it('is added to the AC when set and changes nothing for older saves', () => {
        const plain = calculateACWithABP(wearer());
        expect(calculateACWithABP(wearer({}, { bonusAC: 2 }))).toBe(plain + 2);
        expect(calculateACWithABP(wearer({}, { customName: 'x' }))).toBe(plain);
    });
});

describe('armor name with material', () => {
    it('shows the special material, unchanged without one', () => {
        expect(getEnhancedArmorName('Chain Mail', null, undefined)).toBe('Chain Mail');
        expect(getEnhancedArmorName('Chain Mail', { potencyRune: 1 }, { material: 'mithral' })).toBe('+1 Mithral Chain Mail');
    });
});
