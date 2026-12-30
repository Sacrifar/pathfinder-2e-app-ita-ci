import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types/character';
import { getSpells, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { getBattleForms } from '../data/battleForms';
import { createActiveEffect } from './effectInstances';
import { battleFormRangePenalty, computeBattleFormView } from './battleFormView';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { activeElementalDice } from './conditionalDamage';
import { weaponCriticalDamage } from './weaponCriticalDamage';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { planSpellAttack, planSpellDamage } from '../components/common/GlobalDiceDisplay.rollPlans';
import { parseDiceFormula, recomputeRollFrom3DResults, splitSpellDamage } from './rollFrom3DResults';
import { armBarSpellshape } from './spellshapeBar';
import { clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { DiceRoll } from '../types/dice';

const card = (name: string, choices?: Record<string, string>) => createActiveEffect(getEffectByName(name)!, name, { choices });
const hero = (cls: string, level: number, position?: string): Character => ({
    ...createEmptyCharacter(), level, classId: getClassIdByName(cls)!,
    activeEffects: position ? [card('Aquatic Combat', { aquaticPosition: position })] : [],
});
const positions = ['through-water', 'target-submerged', 'submerged'];
const magic = (character: Character, name: string, rank: number) => {
    const spell = getSpells().find(s => s.name === name)!;
    return buildSpellRollData({
        character, spell, heightenedLevel: rank, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
        mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 7, spellDC: 17 }, language: 'en', t: (k: string) => k,
        getName: (e: { name: string }) => e.name, spellRequiresAttackRoll: () => spell.traits.includes('attack'),
        bloodragerCastDrained: () => undefined,
    } as unknown as Parameters<typeof buildSpellRollData>[0]).spellData;
};
const box = (formula: string, extra: Partial<DiceRoll>) => {
    const parsed = parseDiceFormula(formula);
    const results = parsed.dice.map(({ sides, count }) => ({ sides, rolls: Array(count).fill({ value: 1 }) }));
    return recomputeRollFrom3DResults({ id: 'r', formula, rolls: [], total: 0, modifier: 0, timestamp: 0,
        isCritSuccess: false, isCritFailure: false, label: '', ...extra }, results, parsed)!.total;
};
function strike(c: Character, name: string, runes: string[] = []) {
    const w = getWeapons().find(s => s.name === name)!;
    const pg: Character = { ...c, activeConditionalDamage: runes, equipment: [
        { id: w.id, instanceId: 'w', name, bulk: 1, wielded: { hands: 2 }, runes: { potencyRune: 2, propertyRunes: runes } },
    ] };
    const item = getEquippedStrikeItems(pg, getWeapons()).find(i => i.weaponData.name === name)!;
    const { view } = buildWeaponStrikeView(pg, item.weaponData, item as EquippedItem, true,
        r => activeElementalDice(r, pg.activeConditionalDamage, 'w'));
    const lines = (['en', 'it'] as const).map(language => getStrikeLine(pg, item, { language, t: k => k }).damageText);
    return { view, lines, crit: weaponCriticalDamage({ formula: view.damage, fatalDie: view.fatalDie, criticalDice: view.criticalDice }) };
}

describe('B1844 · Player Core p. 406', () => {
    it('minimo una volta per attacco, prima del ×2 anche con i dadi 3D', () => {
        const c = { ...hero('Druid', 1), activeEffects: [card('Serene Mutagen (Moderate)')] };
        const spellData = magic(c, 'Ignition', 1);
        expect(spellData.damage).toBe('2d4-2 fire');
        for (const factor of [2, undefined] as const) {
            const plan = planSpellDamage(spellData, spellData.damage!, factor);
            expect(box(plan.formula, { spellData, doubled: !!factor })).toBe(factor ?? 1);
        }
        expect(box('2d4-2 fire', { spellData: magic(c, 'Fireball', 3) })).toBe(0);
        expect(box('2d4-2 healing', { spellData: magic(c, 'Soothe', 1) })).toBe(0);
        expect(box('1d4-1 persistent fire', { spellData })).toBe(0);
        // The window marks the initial damage explicitly, even if an extra
        // changes the formula compared with the printed spell.
        expect(box('1d4-1 fire + 1d6-1 cold', { spellData, damage: true })).toBe(1);
    });
    it('i dadi di un attacco magico infuso restano separati da quelli dell’arma', () => {
        const die = { count: 1, sides: 4, results: [1], total: 1 };
        for (const factor of [1, 2]) {
            const parts = ['fire', 'cold'].map(damageType => ({ formula: '1d4-1', damageType, factor }));
            const split = splitSpellDamage([die, die, die], -2, parts);
            expect(split.modifier).toBe(0);
            expect(split.dice).toEqual([die]);
            expect(split.extras.reduce((v, e) => v + e.value, 0)).toBe(factor);
            const save = splitSpellDamage([die, die], -1, [{ ...parts[0], nonAttack: true }]);
            expect(save.extras[0].value).toBe(0);
        }
    });
});

it('B1846 · tipo fisico scelto al tiro, nessuna penalità per la scelta perforante', () => {
    const c = hero('Druid', 1, 'through-water');
    const ticks = (name: string) => magic(c, name, 1).optionalModifiers?.filter(m => m.id === 'aquatic-combat:attack');
    expect(ticks('Slashing Gust')).toHaveLength(1);
    expect(ticks('Gouging Claw')?.map(m => m.conditions)).toEqual([['the attack passes through water', 'item:damage:type:slashing']]);
    expect(ticks('Telekinetic Projectile')?.map(m => m.conditions)).toEqual([['the attack passes through water', 'bludgeoning or slashing damage']]);
});

it('B1845 · Drake Rifle, rimangono i dadi freddi sul Colpo e sul critico', () => {
    const rifle = (position?: string, runes?: string[]) => {
        const c = hero('Fighter', 10, position);
        c.activeEffects!.push(card('Emblazon Energy', { weapon: 'w', damageType: 'cold', matchingDomain: 'no' }));
        return strike(c, 'Drake Rifle (Fire)', runes);
    };
    for (const p of [undefined, 'target-submerged', 'through-water']) {
        const { lines, view } = rifle(p);
        expect(lines[0]).toBe('1d10 fire +1d4 cold');
        expect(view.optionalModifiers?.some(m => m.persistentRoll?.damageType === 'fire')).toBe(true);
    }
    const { lines, view, crit } = rifle('submerged');
    expect(lines).toEqual(['1d4 cold', '1d4 freddo']);
    expect(view.damage).toBe('1d4');
    expect(view.diceGroupTypes).toEqual(['cold']);
    expect(view.optionalModifiers?.some(m => m.persistentRoll?.damageType === 'fire')).toBe(false);
    expect(box(crit.rollFormula, { doubled: true })).toBe(2);
    const frost = rifle('submerged', ['flaming', 'frost']);
    expect(frost.view.damage).toBe('1d6+1d4');
    expect(frost.lines[0]).not.toContain('fire');
    expect(box(frost.crit.rollFormula, { doubled: true })).toBe(4);
    expect(strike(hero('Fighter', 10, 'submerged'), 'Drake Rifle (Fire)').view.damage).toBe('');
});

it.each(positions)('B1846 · Hydraulic Push, una spunta di circostanza (%s)', pos => {
    const c = hero('Druid', 5, pos);
    const spell = magic(c, 'Hydraulic Push', 1);
    const ticks = spell.optionalModifiers?.filter(m => m.id === 'aquatic-combat:attack') ?? [];
    expect(spell.damage).toBe('3d6 bludgeoning');
    expect(ticks).toHaveLength(1);
    expect(ticks[0]).toMatchObject({ bonus: -2, bonusType: 'circumstance', selectors: ['spell-attack'] });
    try {
        expect(planSpellAttack(spell, 1, false).modifier).toBe(7);
        setArmedModifier(ticks[0], true, spell.scopeKey);
        expect(planSpellAttack(spell, 1, false).modifier).toBe(5);
        expect(planSpellAttack(spell, 2).modifier).toBe(0);
    } finally { clearArmedModifiers(); }
    for (const name of ['Ignition', 'Fireball', 'Thunderstrike']) {
        expect(magic(c, name, 3).optionalModifiers?.some(m => m.id === ticks[0].id)).toBe(false);
    }
});

it('B1848 · ragnatela, a 15 piedi si usa il secondo incremento se un estremo è immerso', () => {
    const formId = getBattleForms().find(f => f.name === 'Insect Form (Spider)')!.id;
    for (const pos of [undefined, ...positions]) {
        const c = hero('Druid', 5, pos);
        const web = computeBattleFormView(c, { formId, rank: 3, source: 'spell' })!.strikes.find(s => s.slug === 'web')!;
        const half = pos === 'submerged' || pos === 'target-submerged';
        expect(web.range).toEqual(half ? { incrementFt: 10, maxFt: 60 } : { incrementFt: 20, maxFt: 120 });
        const inc = Math.ceil(15 / web.range!.incrementFt!);
        expect(web.attack + battleFormRangePenalty(web.range, inc, c)!).toBe(half ? 11 : 13);
        const angel = computeBattleFormView({ ...c, level: 14 }, {
            formId: 'Fi66csT9OiBGmPZ0', rank: 7, source: 'spell', choices: { 'angel-form': 'choral' },
        })!;
        expect(angel.strikes.find(s => s.slug === 'piercing-hymn')!.range).toEqual({ maxFt: 90 });
    }
});

it('B1849 · Spiritual Secret converte Palla di Fuoco prima del controllo del tipo', () => {
    for (const pos of [undefined, 'submerged']) {
        const c = armBarSpellshape({ ...hero('Witch', 16, pos), feats: ['seneschal-witch-dedication', 'spiritual-secret']
            .map(featId => ({ featId, level: 2, source: 'class' as const, slotType: 'class' as const })) }, 'spiritual-secret');
        expect(magic(c, 'Fireball', 3).damage).toBe('6d6 spirit');
        expect(magic(c, 'Heal', 3).healing).toContain('vitality');
    }
});
