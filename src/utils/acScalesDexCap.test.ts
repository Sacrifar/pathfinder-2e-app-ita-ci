/**
 * Il tetto di Destrezza +3 delle tre scaglie (Squame d'Acciaio, Pelle Squamosa, Scaglie del Drago): vale senza armatura indossata, e fra
 * più tetti vale il più basso.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getArmor, getFeats, getGear } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { calculateConditionPenalties } from './conditionModifiers';
import { getItemDexCap } from './equipmentRules';
import { getAC } from './sheetStats';

beforeAll(async () => {
    await loadContentTranslations();
});

const feat = (name: string): CharacterFeat => {
    const found = getFeats().find(f => f.name === name)!;
    expect(found, name).toBeDefined();
    return { featId: found.id, level: 1, source: 'class', slotType: 'class' };
};

const build = (level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}): Character => {
    const c = createEmptyCharacter();
    return recalculateCharacter({ ...c, classId: classes.find(x => x.name === 'Monk')!.id, level, feats, ...extra } as Character);
};

const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));

/** Destrezza +4: le caratteristiche si scrivono dopo il ricalcolo, che le rifà dagli aumenti */
const nimble = (c: Character): Character => ({ ...c, abilityScores: { ...c.abilityScores, dex: 18 } });

const wear = (name: string, list: 'gear' | 'armor' = 'gear'): Partial<Character> => {
    const item = (list === 'gear' ? getGear() : getArmor()).find(g => g.name === name)!;
    expect(item, name).toBeDefined();
    return { equipment: [{ id: item.id, name: item.name, bulk: 0, worn: true, invested: true }], ...(list === 'armor' ? { equippedArmor: item.id } : {}) } as Partial<Character>;
};

describe('CA: tetto di Destrezza +3 delle scaglie', () => {
    it.each([
        ['Scales of Steel', ['Scales of Steel']],
        ['Scaly Hide', ['Scaly Hide']],
        ['Scales of the Dragon', ['Dragon Disciple Dedication', 'Scales of the Dragon']],
    ])('%s: senza armatura la Destrezza +4 conta +3', (_name, names) => {
        const scaled = build(5, names.map(feat));
        expect(getItemDexCap(scaled)).toBe(3);
        // +2 delle scaglie, -1 di Destrezza oltre il tetto
        expect(ac(nimble(scaled)) - ac(nimble(build(5)))).toBe(1);
    });

    it('vale il tetto più basso (Bracciali di Forza +5); l\'abito da esploratore non è un\'armatura', () => {
        expect(getItemDexCap(build(5, [feat('Scaly Hide')], wear('Bands of Force')))).toBe(3);
        expect(getItemDexCap(build(5, [feat('Scaly Hide')], wear('Explorer\'s Clothing', 'armor')))).toBe(3);
    });

    it('con un\'armatura indossata il tetto delle scaglie non vale', () => {
        expect(getItemDexCap(build(5, [feat('Scaly Hide')], wear('Leather Armor', 'armor')))).toBeUndefined();
    });

    it('il tetto di Pelle Animale resta quello del suo codice: non tocca chi è in ira con l\'armatura', () => {
        const raging = { conditions: [{ id: 'rage' }] } as unknown as Partial<Character>;
        expect(getItemDexCap(build(6, [feat('Animal Skin')], { ...raging, ...wear('Leather Armor', 'armor') }))).toBeUndefined();
    });
});
