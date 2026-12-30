import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types/character';
import { getAncestries, getSpells, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName, getEffectLibrary } from '../data/effectLibrary';
import type { BattleFormSelection } from '../data/battleForms';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { getCharacterSize } from './characterSize';
import { getCharacterReach } from './strikeReach';
import { getActiveRules } from './activeRules';
import { getEffectiveConditions } from './conditionModifiers';
import { processEffectBonuses } from './recalcEffects';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { activeElementalDice } from './conditionalDamage';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { getWeaponRange } from './weaponRange';
import { computeBattleFormView } from './battleFormView';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { imbuedSpellDamage } from './magusSpellstrikeStrike';
import { resolveSpellDamage } from './spellRollModifiers';
import { getWeaponDamageParts } from './pf2e-math';
import { recalculateCharacter } from './characterRecalculator';

const card = (name: string, choices?: Record<string, string>) =>
    createActiveEffect(getEffectByName(name)!, name, { choices });
const water = (position?: string) => card('Aquatic Combat', position ? { aquaticPosition: position } : undefined);
const base = (): Character => ({ ...createEmptyCharacter(), level: 10, classId: getClassIdByName('Fighter')! });
const reload = (c: Character) => migrateCharacter(JSON.parse(JSON.stringify(c)));
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

describe('B1840, Player Core p. 437', () => {
    it('sul fondo spariscono solo le componenti di fuoco, anche ai dadi. La runa Underwater le conserva', () => {
        const sword = weapon('Longsword');
        const c: Character = { ...base(), activeConditionalDamage: ['flaming', 'frost'],
            equipment: [{ id: sword.id, instanceId: 'w', name: sword.name, bulk: 1, wielded: { hands: 1 },
                runes: { potencyRune: 2, propertyRunes: ['flaming', 'frost'] },
                customization: { extraDamage: [{ id: 'flame', amount: '3', damageType: 'fire' },
                    { id: 'cold', amount: '1d4', damageType: 'cold' }] } }],
            activeEffects: [card('Emblazon Energy', { weapon: 'w', damageType: 'fire', matchingDomain: 'no' })] };
        function strike(pg: Character) {
            const item = getEquippedStrikeItems(pg, getWeapons()).find(i => i.weaponData.name === 'Longsword')!;
            const line = getStrikeLine(pg, item, { language: 'en', t: k => k });
            const { view } = buildWeaponStrikeView(pg, item.weaponData, item as EquippedItem, false,
                r => activeElementalDice(r, pg.activeConditionalDamage, 'w'));
            return { text: line.damageText, dice: view.extraTypedDice, flat: view.extraTypedDamage, damage: view.damage };
        }
        const surface = strike(c);
        expect(surface.text).toContain('fire');
        expect(surface.flat).toContainEqual({ damageType: 'fire', value: 3 });
        const submerged = { ...c, activeEffects: [...c.activeEffects!, water()] };
        const bottom = strike(submerged);
        expect(bottom.text).toContain('slashing');
        expect(bottom.text).not.toContain('fire');
        expect(bottom.flat).toEqual([]);
        expect(bottom.dice?.map(d => d.damageType)).toEqual(['cold', 'cold']);
        expect(bottom.damage.replace(/\s/g, '')).toBe('1d8+1d6+1d4');
        for (const pos of ['through-water', 'target-submerged']) {
            expect(strike(reload({ ...c, activeEffects: [...c.activeEffects!, water(pos)] }))).toEqual(surface);
        }
        const rune = { ...c.equipment[0], runes: { propertyRunes: ['underwater', 'flaming', 'frost'] } };
        expect(strike({ ...submerged, equipment: [rune] })).toEqual(surface);
        expect(strike(c)).toEqual(surface);
    });

    it('il solo attraversamento lascia la gittata intera. Le difese valgono solo per chi è immerso', () => {
        const bow = weapon('Shortbow');
        expect(defaultEffectChoices(getEffectByName('Aquatic Combat')!)).toEqual({ aquaticPosition: 'submerged' });
        for (const pos of ['through-water', 'target-submerged', 'submerged', undefined]) {
            const c = { ...base(), activeEffects: [water(pos)] };
            expect(getWeaponRange(c, bow).increment).toBe(pos === 'through-water' ? 60 : 30);
            const self = pos === 'submerged' || !pos;
            expect(getActiveRules(c, ['Resistance']).some(r => r.source.name === 'Aquatic Combat')).toBe(self);
            expect(getActiveRules(c, ['FlatModifier']).some(r => r.source.id === 'aquatic-combat')).toBe(self);
            const spell = resolveSpellDamage(c, {}, '2d6 bludgeoning + 3d6 fire + 1d4 persistent fire', 3);
            expect(spell.damage).toBe(self ? '2d6 bludgeoning' : '2d6 bludgeoning + 3d6 fire + 1d4 persistent fire');
        }
    });

    it('la Furia elementale aggiunge fuoco solo fuori dall’acqua e il Colpo resta fisico', () => {
        const c = recalculateCharacter({ ...base(), level: 3, classId: getClassIdByName('Barbarian')!,
            classSpecializationId: 'instinct_elemental', barbarianInstinctChoice: { elementalElement: 'fire' },
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } as Character);
        const sword = weapon('Longsword');
        expect(getWeaponDamageParts(c, sword)!.typedOther).toContainEqual({ damageType: 'fire', value: 4 });
        expect(getWeaponDamageParts({ ...c, activeEffects: [water()] }, sword)!.typedOther).toEqual([]);
    });

    it('Element Embodied, fuoco, il danno fisico resta e il fuoco sparisce anche dagli extra', () => {
        const form = { formId: 'lmAwCy7isFvLYdGd', rank: 10, source: 'spell' } as BattleFormSelection;
        const before = computeBattleFormView(base(), form)!.strikes;
        const after = computeBattleFormView({ ...base(), activeEffects: [water()] }, form)!.strikes;
        expect(before.some(s => s.extras.some(d => d.damageType === 'fire'))).toBe(true);
        for (const [i, s] of after.entries()) {
            expect(s.extras.some(d => d.damageType === 'fire')).toBe(false);
            if (before[i].damage.damageType === 'fire') expect(s.damage.dice ?? 0).toBe(0);
            else expect(s.damage.formula).toBe(before[i].damage.formula);
        }
    });
});

describe('B1841, Mutageno Sereno', () => {
    it('il tiro a parte sul critico e il Colpo Magico usano i dadi finali', () => {
        const spell = getSpells().find(s => s.name === 'Ignition')!;
        const character = { ...base(), level: 1, activeEffects: [card('Serene Mutagen (Moderate)')] };
        function roll(c: Character) {
            return buildSpellRollData({
                character: c, spell, heightenedLevel: 1, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set(),
                mainStats: { keyAbility: 'int', keyMod: 4, spellAttack: 7, spellDC: 17 }, language: 'en', t: (k: string) => k,
                getName: (e: { name: string }) => e.name, spellRequiresAttackRoll: () => true, bloodragerCastDrained: () => undefined,
            } as unknown as Parameters<typeof buildSpellRollData>[0]).spellData;
        }
        expect(roll(character).damage).toBe('2d4-2 fire');
        expect(roll(character).conditionalPersistent?.[0].damage).toBe('1d4-1 persistent fire');
        const submerged = { ...character, activeEffects: [...character.activeEffects, water()] };
        expect(roll(submerged).damage).toBeFalsy();
        expect(roll(submerged).conditionalPersistent).toBeUndefined();
        const option = { spell, rank: 1 };
        expect(imbuedSpellDamage(option, character).parts).toEqual([{ formula: '2d4-2', damageType: 'fire' }]);
        expect(imbuedSpellDamage(option, submerged)).toMatchObject({ parts: [], separate: [] });
    });

    it('conta i dadi per componente, rispetta le cure e la soppressione dello svantaggio', () => {
        const c = { ...base(), activeEffects: [card('Serene Mutagen (Major)')] };
        const formula = '4d6+2 fire + 1d4 persistent fire + 2d8-1 cold + 5 splash acid';
        expect(resolveSpellDamage(c, {}, formula, 4).damage).toBe('4d6-2 fire + 1d4-1 persistent fire + 2d8-3 cold + 5 splash acid');
        expect(resolveSpellDamage(c, { name: 'Heal' }, '3d8 vitality', 3, 24)).toMatchObject({
            damage: '3d8-3 vitality', healing: '3d8+24 vitality',
        });
        expect(resolveSpellDamage(c, { healingOnly: true }, '2d8 healing', 1).damage).toBe('2d8 healing');
        expect(resolveSpellDamage({ ...c, mutagenVials: { [c.activeEffects[0].id]: 1 } }, {}, formula, 4).damage).toBe(formula);
        expect(resolveSpellDamage({ ...c, activeEffects: [card('Bendy-Arm Mutagen (Lesser)')] }, {}, formula, 4).damage).toBe(formula);
        const perfect = { ...c, level: 20, classId: getClassIdByName('Alchemist')!,
            feats: [{ featId: 'perfect-mutagen', level: 20, source: 'class' as const }] };
        expect(resolveSpellDamage(perfect, {}, formula, 4).damage).toBe(formula);
    });
});

describe('B1842, Ingrandire', () => {
    it('sopprime tutte le regole senza cancellare la scelta e considera anche la taglia da mutageno', () => {
        const minotaur = { ...base(), ancestryId: getAncestries().find(a => a.name === 'Minotaur')!.id };
        const large = card('Enlarge', { enlarge: 'large' });
        const huge = card('Enlarge', { enlarge: 'huge' });
        for (const c of [minotaur, { ...base(), activeEffects: [card("Assume Earth's Mantle")] }, { ...base(), activeEffects: [card('Applereed Mutagen (Lesser)')] }]) {
            expect(getCharacterSize(c)).toBe('large');
            const on = processEffectBonuses(reload({ ...c, activeEffects: [...c.activeEffects ?? [], large] }));
            expect(on.activeEffects).toContainEqual(large);
            expect(getActiveRules(on).filter(r => r.source.name === 'Enlarge')).toEqual([]);
            expect(getCharacterReach(on)).toBe(getCharacterReach(c));
            expect(getEffectiveConditions(on).some(cond => cond.id === 'clumsy')).toBe(false);
        }
        const tall = { ...minotaur, activeEffects: [card('Applereed Mutagen (Greater)')] };
        expect(getCharacterSize(tall)).toBe('huge');
        for (const effect of [large, huge]) {
            expect(getActiveRules({ ...tall, activeEffects: [...tall.activeEffects, effect] }).some(r => r.source.name === 'Enlarge')).toBe(false);
        }
        const valid = { ...minotaur, activeEffects: [huge] };
        expect(getCharacterSize(valid)).toBe('huge');
        expect(getEffectiveConditions(valid)).toContainEqual(expect.objectContaining({ id: 'clumsy', value: 1 }));
        expect(getCharacterSize({ ...base(), activeEffects: [large] })).toBe('large');
        expect(getEffectLibrary().filter(e => e.rules.some(r => r.key === 'CreatureSize')).map(e => e.name).sort()).toEqual([
            'Applereed Mutagen (Greater)', 'Applereed Mutagen (Lesser)', 'Applereed Mutagen (Moderate)', 'Enlarge',
        ]);
    });
});
