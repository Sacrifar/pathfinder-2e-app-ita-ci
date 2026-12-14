/**
 * Shield Augmentation (lotto D8): «A shield augmentation grants your shield one or more weapon traits, chosen when the augmentation is created. You can either choose
 * to add the backswing or forceful trait, or you can choose two of the following weapon traits: disarm, nonlethal, shove, thrown 10 feet, trip, or versatile S».
 * I tratti sono scelte della voce d'inventario; lo scudo che porta l'aumento e' designato sulla stessa voce (instanceId) e i tratti vanno solo al suo Colpo di Scudo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getItemSelections } from './itemRuleChoices';
import { isShieldAdjustment } from './strikePropertyRules';

const shield = (name: string, instanceId: string): EquippedItem => {
    const s = getShields().find(x => x.name === name);
    if (!s) throw new Error(`shield ${name} not found`);
    return { id: s.id, instanceId, name, bulk: 1, quantity: 1 };
};
const aug = (choices: Record<string, string>, worn = true): EquippedItem => {
    const g = getGear().find(x => x.name === 'Shield Augmentation');
    if (!g) throw new Error('Shield Augmentation not found');
    return { id: g.id, instanceId: 'aug-1', name: g.name, bulk: 0, quantity: 1, ...(worn ? { worn: true } : {}), ruleChoices: choices };
};
const bash = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { isShieldBash?: boolean }).isShieldBash)?.weaponData;
const build = (equipment: EquippedItem[], equippedShield = 's-1'): Character => {
    const entry = equipment.find(e => e.instanceId === equippedShield)!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3, equipment, equippedShield: entry.id, equippedShieldInstanceId: equippedShield } as unknown as Character);
};
const base = [shield('Buckler', 's-1'), shield('Steel Shield', 's-2')];

describe('Shield Augmentation: scudo designato', () => {
    it('riconosce l\'aggiunta di scudo dalle regole', () => {
        const g = getGear().find(x => x.name === 'Shield Augmentation')!;
        expect(isShieldAdjustment(g.rules)).toBe(true);
        expect(isShieldAdjustment(getGear().find(x => x.name === 'Bandolier')?.rules)).toBe(false);
    });

    it('designato lo scudo portato: il Colpo di Scudo prende i due tratti scelti', () => {
        const c = build([...base, aug({ traitOne: 'disarm', traitTwo: 'shove', designatedShield: 's-1' })]);
        const traits = bash(c)!.traits;
        expect(traits).toEqual(expect.arrayContaining(['disarm', 'shove']));
    });

    it('backswing o forceful da soli: un solo tratto (la seconda scelta non vale)', () => {
        const c = build([...base, aug({ traitOne: 'forceful', traitTwo: 'shove', designatedShield: 's-1' })]);
        const traits = bash(c)!.traits;
        expect(traits).toContain('forceful');
        expect(traits).not.toContain('shove');
    });

    it('lo scudo designato e\' un altro (non portato): nessun tratto', () => {
        const c = build([...base, aug({ traitOne: 'disarm', traitTwo: 'shove', designatedShield: 's-2' })]);
        expect(bash(c)!.traits).not.toContain('disarm');
    });

    it('nessuno scudo designato, o l\'aumento non e\' indossato: nessun tratto', () => {
        expect(bash(build([...base, aug({ traitOne: 'disarm', traitTwo: 'shove' })]))!.traits).not.toContain('disarm');
        expect(bash(build([...base, aug({ traitOne: 'disarm', traitTwo: 'shove', designatedShield: 's-1' }, false)]))!.traits).not.toContain('disarm');
    });

    it('scudo rimosso: la scelta resta salvata sulla voce e non fa nulla', () => {
        const c = build([...base, aug({ traitOne: 'disarm', traitTwo: 'shove', designatedShield: 's-2' })]);
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 's-2') } as Character);
        expect(without.equipment.find(e => e.instanceId === 'aug-1')?.ruleChoices?.designatedShield).toBe('s-2');
        expect(bash(without)!.traits).not.toContain('disarm');
    });

    it('la selezione dello scudo passa dalle scelte della voce', () => {
        const g = getGear().find(x => x.name === 'Shield Augmentation')!;
        expect(getItemSelections(g.rules, { traitOne: 'disarm', designatedShield: 's-1' })).toMatchObject({ traitOne: 'disarm', designatedShield: 's-1' });
    });
});
