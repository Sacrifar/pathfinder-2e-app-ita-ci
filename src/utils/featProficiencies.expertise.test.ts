import { describe, expect, it } from 'vitest';
import { getFeatById, getWeapons } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';

function build(cls: string, origin: string, raw: boolean): Character {
    const pick = (slug: string, level: number, source: CharacterFeat['source']): CharacterFeat => {
        const feat = getFeatById(slug)!;
        return { featId: raw ? feat.rawId! : feat.id, level, source };
    };
    const feats = origin === 'executioner' ? [pick('vigilante-dedication', 2, 'class'), pick('executioner-weapon-training', 4, 'class')] : [
        pick(origin + '-weapon-familiarity', 1, 'ancestry'),
        pick(origin + '-weapon-expertise', 13, 'ancestry'),
    ];
    const glaive = getWeapons().find(w => w.name === 'Glaive')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level: 13, feats,
        abilityBoosts: { ancestry: [], background: [], class: cls === 'Wizard' ? 'int' : 'cha', free: [], levelUp: {} },
        equipment: [{ id: glaive.id, name: glaive.name, bulk: 2, quantity: 1, wielded: { hands: 2 } }],
    } as Character);
}

describe('B2060 · Weapon Expertise', () => {
    it('S10, la glaive dello Stregone recupera attacco e specializzazione', () => {
        const c = build('Sorcerer', 'conrasu', true);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.name === 'Glaive')!;
        const line = getStrikeLine(c, item, { language: 'en', t: k => k });
        expect(line.baseAttackBonus).toBe(17);
        expect(line.damageBreakdown.total).toMatch(/\+\s*2\b/);
    });

    for (const [origin, names] of Object.entries({
        conrasu: ['Glaive', 'Longsword', 'Shortbow', 'Composite Shortbow', 'Longspear', 'Spear'],
        azarketi: ['Trident'], genie: ['Falchion'], ghoran: ['Hatchet'],
        vanara: ['Chakram'], vishkanya: ['Kukri'], executioner: ['Greataxe'],
    })) {
        for (const cls of ['Wizard', 'Sorcerer']) {
            it(`${cls} · ${origin} · scende e risale senza perdere le scelte`, () => {
                const c = build(cls, origin, cls === 'Sorcerer');
                const low = recalculateCharacter({ ...c, level: 12 });
                const high = recalculateCharacter({ ...low, level: 14 });
                expect(low.feats).toEqual(c.feats);
                for (const name of names) {
                    const weapon = getWeapons().find(w => w.name === name)!;
                    const rank = (sheet: Character) => getWeaponProficiencyIndexForWeapon(sheet, weapon);
                    // Both classes reach expert in simple weapons and unarmed attacks at 11.
                    const alreadyExpert = weapon.category === 'simple' || origin === 'executioner';
                    expect([rank(low), rank(c), rank(high)], name).toEqual([alreadyExpert ? 2 : 1, 2, 2]);
                }
                expect(getWeaponProficiencyIndexForWeapon(high, getWeapons().find(w => w.name === 'Greatsword')!)).toBe(0);
            });
        }
    }
});
