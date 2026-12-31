import { afterEach, expect, it } from 'vitest';
import { ancestries, classes, getFeatById, getWeapons, heritages } from '../data';
import { it as italian } from '../i18n/it';
import { formatRollAtom } from './rollAtomLabel';
import { localizeSourceName } from './sourceNameLabel';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getOptionalRollModifiers } from './situationalEffects';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { AQUATIC_COMBAT_EFFECT_ID } from './rangeToggles';
import { setSituationToggle } from './situationalToggles';
import { getBuffBonus, withStrikeDamageBuffs } from './conditionModifiers';
import { calculateSkills } from './sheetStats';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { getSheetContext } from './printSheet';

const feat = (id: string, level = 1): CharacterFeat => ({ featId: id, level, source: 'bonus' });
function bard(level: number, feats: CharacterFeat[]): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), level, feats,
        classId: classes.find(c => c.name === 'Bard')!.id,
        ancestryId: ancestries.find(a => a.name === 'Android')!.id });
}
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const ticks = (c: Character, name: string) => getWeaponOptionalModifiers(c, weapon(name), undefined, undefined, 'arma');

it('Android Lore concede tutte e tre le competenze, anche dopo la migrazione allo slug', () => {
    for (const id of ['android-lore', getFeatById('android-lore')!.rawId!]) {
        for (const level of [1, 10, 20]) {
            const c = bard(level, [feat(id)]);
            const { conditionPenalties, armorPenaltyInfo } = getSheetContext(c);
            const skills = calculateSkills(c, conditionPenalties, armorPenaltyInfo);
            for (const name of ['Android Lore', 'Crafting', 'Thievery']) {
                expect.soft(skills.find(s => s.name === name), name).toMatchObject({ proficiency: 'trained', modifier: 1 + level + 2 });
            }
        }
    }
});

it('Predone Subacqueo esenta solo la mischia, anche con danni contundenti', () => {
    const c = recalculateCharacter({ ...bard(10, [feat('underwater-marauder', 10)]), activeEffects: [{ id: 'a', effectId: AQUATIC_COMBAT_EFFECT_ID }] });
    for (const [name, atteso] of [['Longsword', []], ['Staff', []], ['Sling', [-2]], ['Shortbow', []]] as const) {
        expect.soft(ticks(c, name).filter(m => m.name === 'Aquatic Combat').map(m => m.bonus), name).toEqual(atteso);
    }
});

it.each([
    ['dire-form', 'change-shape:natural-hybrid'],
    ['ceremony-of-growth', 'ceremony-of-growth'],
    ['strength-of-eight-legions', 'strength-of-the-eight-legions'],
    ['scion-transformation', ''],
])('%s dà il bonus di Ingrandire senza seconda spunta e senza cumulo', (id, toggle) => {
    const base = bard(17, [feat(id, 17)]);
    if (id === 'dire-form') base.heritageId = heritages.find(h => h.name === 'Beastkin')!.id;
    const c = toggle ? recalculateCharacter(setSituationToggle(base, toggle, true)) : base;
    const bonus = (pg: Character, melee: boolean) => getBuffBonus(withStrikeDamageBuffs(pg.buffs, melee), 'damage');
    expect.soft(bonus(c, true)).toBe(2);
    expect.soft(bonus(c, false)).toBe(0);
    for (const [size, rank, expected] of [['large', 2, 2], ['huge', 4, 4]] as const) {
        const spell = createActiveEffect(getEffectByName('Enlarge')!, 'e', { rank, choices: { enlarge: size } });
        expect.soft(bonus(recalculateCharacter({ ...c, activeEffects: [spell] }), true)).toBe(expected);
    }
    expect.soft(ticks(c, 'Longsword').some(m => m.source === getFeatById(id)!.name)).toBe(false);
    if (toggle) expect.soft(bonus(recalculateCharacter(setSituationToggle(c, toggle, false)), true)).toBe(0);
});

afterEach(() => clearArmedModifiers());

it.each(['slippery-prey', '5YlHrBCZJmb6Q4Lz'])('%s riduce solo i tentativi ripetuti di Sfuggire con la stessa abilità', id => {
    for (const [level, proficiency, mod, attesi] of [
        [8, 'trained', 14, [10, 6]], [10, 'expert', 18, [14, 10]], [13, 'master', 23, [20, 17]], [19, 'legendary', 32, []],
    ] as const) {
        const c = bard(level, [feat(id, 2)]);
        for (const skill of ['Acrobatics', 'Athletics']) {
            const pg = { ...c, skills: c.skills.map(s => s.name === skill ? { ...s, proficiency } : s) };
            const selector = 'skill-' + skill.toLowerCase();
            const mods = getOptionalRollModifiers(pg, selector).filter(m => m.source === 'Slippery Prey');
            expect.soft(mods.map(m => {
                setArmedModifier(m, true);
                return applyArmedModifiers(selector, mod).modifier;
            })).toEqual(attesi);
            for (const m of mods) {
                expect(localizeSourceName(m.source, 'it')).toBe('Preda Sfuggente');
                expect(formatRollAtom(m.conditions[0], { language: 'it', t: k => italian[k] ?? k })).toMatch(/^Sfuggire, /);
                expect(m.exclusiveGroup).toBe('slippery-prey');
                expect(m.excludeSelectors).toContain('initiative');
            }
            expect(ticks(pg, 'Staff').some(m => m.source === 'Slippery Prey')).toBe(false);
        }
    }
});
