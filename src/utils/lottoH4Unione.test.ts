/**
 * Lotto H4 dopo l'unione con H1: i numeri che la finestra dei dadi tira (`buildWeaponStrikeView`, che separa il danno piatto di un altro tipo) devono vedere il tipo che le regole
 * H4 danno al Colpo, e il bonus di stato di Ingrandire (+2/+4, senza tipo proprio) deve restare nel totale.
 *  - Firework Technician: la fiala versatile e' di FUOCO: un danno extra di fuoco e' del suo tipo (nel totale), mai messo a parte; senza la Dedizione la fiala e' acida e il fuoco e' a parte.
 *  - Ingrandire: il +2 di stato al danno in mischia e' nel totale della formula, nessun valore a parte.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type ActiveEffect, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getEffectByName } from '../data/effectLibrary';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeView } from './weaponStrikeView';

const flat = (formula: string) => [...formula.matchAll(/\+\s*(\d+)(?!\d*d)/g)].reduce((n, m) => n + Number(m[1]), 0);
const build = (feats: CharacterFeat[], equipment: EquippedItem[], effects: ActiveEffect[] = []): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats, equipment, activeEffects: effects,
} as unknown as Character);
/** The view of the Strike as the sheet builds it: the weapon is the ALTERED one the Strike item carries (its damage type included) */
const viewOf = (c: Character, instanceId: string, customization?: Record<string, unknown>) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!;
    const equipped = { ...(item as object), ...(customization ? { customization } : {}) } as unknown as EquippedItem;
    return buildWeaponStrikeView(c, item.weaponData, equipped, false, () => '').view;
};
const entry = (name: string, instanceId: string): EquippedItem => ({ id: getWeapons().find(w => w.name === name)!.id, instanceId, name, bulk: 0.1, quantity: 1, wielded: { hands: 1 as const } } as EquippedItem);
const feat = (name: string, level: number): CharacterFeat => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat; };
const fireExtra = { extraDamage: [{ id: 'a', amount: '3', damageType: 'fire' }] };

describe('Firework Technician e il danno di un altro tipo (H1)', () => {
    it('con la Dedizione la fiala e\' di fuoco: un +3 fuoco e\' nel totale, nessun valore a parte; senza, il +3 fuoco resta a parte (la fiala e\' acida)', () => {
        const vial = entry('Versatile Vial', 'v1');
        const withFirework = build([feat('Firework Technician Dedication', 2)], [vial]);
        const without = build([], [vial]);
        const baseFire = flat(viewOf(withFirework, 'v1').damage);
        const fire = viewOf(withFirework, 'v1', fireExtra);
        expect(fire.extraTypedDamage).toEqual([]);
        expect(flat(fire.damage)).toBe(baseFire + 3);
        const acid = viewOf(without, 'v1', fireExtra);
        expect(acid.extraTypedDamage).toEqual([{ damageType: 'fire', value: 3 }]);
        expect(flat(acid.damage)).toBe(flat(viewOf(without, 'v1').damage));
    });
});

describe('Ingrandire e il totale del Colpo (H1)', () => {
    it('il +2 di stato (senza tipo proprio) e\' nella formula del Colpo in mischia, nessun valore a parte; Enorme +4', () => {
        const dagger = entry('Dagger', 'd1');
        const effect = (size: 'large' | 'huge') => [createActiveEffect(getEffectByName('Enlarge')!, 'e1', { rank: 2, choices: { enlarge: size } })];
        const base = viewOf(build([], [dagger]), 'd1');
        const large = viewOf(build([], [dagger], effect('large')), 'd1');
        const huge = viewOf(build([], [dagger], effect('huge')), 'd1');
        expect(large.extraTypedDamage).toEqual([]);
        expect(flat(large.damage)).toBe(flat(base.damage) + 2);
        expect(huge.extraTypedDamage).toEqual([]);
        expect(flat(huge.damage)).toBe(flat(base.damage) + 4);
    });
});
