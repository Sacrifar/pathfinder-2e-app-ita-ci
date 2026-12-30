/**
 * Lotto H4 · L14: Ingrandire (Enlarge) è un effetto della libreria che si accende dalla scheda. Descrizione (Remaster): «You grow to size Large and are clumsy 1. Your reach
 * increases by 5 feet (or by 10 feet if you started out Tiny), and you gain a +2 status bonus to melee damage. Heightened (4th) You grow to size Huge. The status bonus to melee
 * damage is +4 and your reach increases by 10 feet (or 15 feet if you started out Tiny).» Al tavolo: taglia, portata dei Colpi, +2/+4 di stato al danno in mischia (non a distanza),
 * Maldestro 1 con la fonte.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices } from './effectInstances';
import { getEquippedStrikeItems, getStrikeExistingBonuses, getStrikeLine } from './strikeData';
import { getCharacterSize } from './recalcMovementSenses';
import { getCharacterReach } from './strikeReach';
import { getEffectiveConditions } from './conditionModifiers';
import { effectChoiceOptions } from '../utils/effectChoiceLabels';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { armedStrikeDamage } from './optionalRollStore';

const weaponByName = (name: string) => getWeapons().find(x => x.name === name)!;
const entry = (name: string, instanceId: string): EquippedItem => ({ id: weaponByName(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const gear = [entry('Dagger', 'i-dag'), entry('Longbow', 'i-bow')];
const enlarge = () => getEffectByName('Enlarge')!;
const on = (size?: 'large' | 'huge'): ActiveEffect[] => [createActiveEffect(enlarge(), 'e1', { rank: 2, choices: size ? { enlarge: size } : defaultEffectChoices(enlarge()) })];
const build = (effects: ActiveEffect[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, ancestryId: ancestries.find(a => a.name === 'Human')!.id, equipment: gear, activeEffects: effects, ...extra,
} as unknown as Character);
const line = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!;
    return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
};
const flatDamage = (text: string): number => Number(/\+(\d+)/.exec(text)?.[1] ?? 0);

describe('Enlarge (Ingrandire)', () => {
    it('è nella libreria degli effetti, con la scelta della taglia Grande / Enorme', () => {
        const def = enlarge();
        expect(def).toBeTruthy();
        expect(def.choices.map(c => c.flag)).toEqual(['enlarge']);
        expect(def.choices[0].options.map(o => o.value)).toEqual(['large', 'huge']);
    });

    it('Grande: taglia Grande, portata 10 ft sui Colpi in mischia, Maldestro 1 da «Enlarge»; a distanza nessuna portata', () => {
        const before = build([]);
        const c = build(on('large'));
        expect(getCharacterSize(before)).toBe('medium');
        expect(getCharacterSize(c)).toBe('large');
        expect(getCharacterReach(before)).toBe(5);
        expect(getCharacterReach(c)).toBe(10);
        expect(line(before, 'i-dag').reachFt).toBe(5);
        expect(line(c, 'i-dag').reachFt).toBe(10);
        expect(line(c, 'i-bow').reachFt).toBeNull();
        expect(getEffectiveConditions(c)).toContainEqual(expect.objectContaining({ id: 'clumsy', value: 1, source: 'Enlarge' }));
        expect(getEffectiveConditions(before).some(x => x.id === 'clumsy')).toBe(false);
    });

    it('+2 di stato al danno in mischia (non al Colpo a distanza); Enorme (4° rango): taglia Enorme, portata 15 ft, +4', () => {
        const base = build([]);
        const large = build(on('large'));
        expect(flatDamage(line(large, 'i-dag').damageText)).toBe(flatDamage(line(base, 'i-dag').damageText) + 2);
        expect(flatDamage(line(large, 'i-bow').damageText)).toBe(flatDamage(line(base, 'i-bow').damageText));
        const huge = build(on('huge'));
        expect(getCharacterSize(huge)).toBe('huge');
        expect(getCharacterReach(huge)).toBe(15);
        expect(line(huge, 'i-dag').reachFt).toBe(15);
        expect(flatDamage(line(huge, 'i-dag').damageText)).toBe(flatDamage(line(base, 'i-dag').damageText) + 4);
    });

    it('cumulo: il +2 di stato è tra i bonus già nel danno del Colpo in mischia (una spunta di stato non si somma: vale il più alto), non su quello a distanza', () => {
        const c = build(on('large'));
        const melee = getWeapons().find(w => w.name === 'Dagger')!;
        const bow = getWeapons().find(w => w.name === 'Longbow')!;
        expect(getStrikeExistingBonuses(c, melee).damage).toContainEqual({ type: 'status', bonus: 2, selector: 'damage' });
        expect(getStrikeExistingBonuses(c, bow).damage.some(b => b.type === 'status' && b.bonus === 2)).toBe(false);
    });

    it('Energy Mutagen (Lesser): un solo +1 con la spunta, solo per le armi da mischia', () => {
        const name = 'Energy Mutagen (Lesser)';
        const mutagen = getEffectByName(name)!;
        const on = build([createActiveEffect(mutagen, 'm1', { rank: 1, choices: { energy: 'fire' } })]);
        const off = recalculateCharacter({ ...on, activeEffects: [] });
        const base = build([]);
        const strike = (pg: Character, name: string) => {
            const item = getEquippedStrikeItems(pg, getWeapons()).find(i => i.name === name)!;
            return buildWeaponStrikeView(pg, item.weaponData, item as EquippedItem, item.isTwoHanded, () => '');
        };
        for (const weapon of ['Dagger', 'Longbow', 'Fist']) {
            const before = strike(base, weapon).view;
            for (const c of [off, on]) {
                const { view, weapon: data } = strike(c, weapon);
                const ticks = (view.optionalModifiers ?? []).filter(m => m.source === name);
                const applies = c === on && weapon === 'Dagger';
                expect.soft(view.damage).toBe(before.damage);
                expect.soft(view.extraTypedDamage).toEqual(before.extraTypedDamage);
                expect.soft(ticks.map(m => m.bonus)).toEqual(applies ? [1] : []);
                const roll = armedStrikeDamage(view.isRanged ? 'ranged-damage' : 'damage', view.damage, view.existingBonuses?.damage ?? [],
                    undefined, 1, m => m.source === name, false, data.damageType, ticks);
                expect.soft(roll.formula).toBe(before.damage + (applies ? '+1' : ''));
                expect.soft(roll.typedExtras).toEqual([]);
            }
        }
    });

    it('spenta, tutto torna come prima (livello e scelta non si perdono: effetto, non modifica del PG)', () => {
        const c = build([]);
        expect(getCharacterSize(c)).toBe('medium');
        expect(getEffectiveConditions(c).some(x => x.id === 'clumsy')).toBe(false);
    });

    it('la scelta della taglia ha etichette in italiano: Taglia → Grande / Enorme', () => {
        const t = (k: string) => (({ 'effects.choiceValue.large': 'Grande', 'effects.choiceValue.huge': 'Enorme' }) as Record<string, string>)[k] ?? k;
        expect(effectChoiceOptions(enlarge().choices[0], t, 'it').map(o => o.label)).toEqual(['Grande', 'Enorme']);
    });
});
