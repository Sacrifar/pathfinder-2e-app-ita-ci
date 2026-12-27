import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getArmorSpecializationResistances } from './armorSpecialization';
import { getClassFeatureByName } from '../data/classFeatures';

const wear = (name: string, level: number, potency = 0): Character => {
    const armor = getArmor().find(a => a.name === name)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level,
        equipment: [{ id: armor.id, name: armor.name, quantity: 1, runes: potency ? { potencyRune: potency } : undefined }],
        equippedArmor: armor.id,
    } as unknown as Character);
};

describe('armorSpecialization (Armor Expertise)', () => {
    it('heavy plate: slashing 2 + potency from level 11', () => {
        expect(getArmorSpecializationResistances(wear('Full Plate', 11))).toEqual([{ type: 'slashing', value: 2 }]);
        expect(getArmorSpecializationResistances(wear('Full Plate', 11, 2))).toEqual([{ type: 'slashing', value: 4 }]);
    });
    it('medium chain: critical hits 4; nothing before level 11 or in light armor', () => {
        expect(getArmorSpecializationResistances(wear('Chain Mail', 11))).toEqual([{ type: 'critical-hits', value: 4 }]);
        expect(getArmorSpecializationResistances(wear('Full Plate', 10))).toEqual([]);
        expect(getArmorSpecializationResistances(wear('Leather Armor', 11))).toEqual([]);
    });
    it('appears among the character resistances after recalculation', () => {
        const c = wear('Breastplate', 11);
        expect(c.resistances.some(r => r.type === 'slashing' && r.value === 1)).toBe(true);
        expect(wear('Breastplate', 10).resistances.some(r => r.type === 'slashing')).toBe(false);
    });
});

describe('armorSpecialization (Inventor, Medium Armor Expertise)', () => {
    const inventor = (name: string, level: number): Character => {
        const armor = getArmor().find(a => a.name === name)!;
        return recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
            classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            equipment: [{ id: armor.id, name: armor.name, quantity: 1 }], equippedArmor: armor.id,
        } as unknown as Character);
    };
    it('Power Suit: resistenza perforante dall\'11, non prima', () => {
        expect(getArmorSpecializationResistances(inventor('Power Suit', 11))).toEqual([{ type: 'piercing', value: 1 }]);
        expect(getArmorSpecializationResistances(inventor('Power Suit', 10))).toEqual([]);
    });
    it('armatura media ordinaria: nessuna specializzazione', () => {
        expect(getArmorSpecializationResistances(inventor('Chain Mail', 11))).toEqual([]);
    });
});
