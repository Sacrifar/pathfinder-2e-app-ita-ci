/**
 * Lotto G0 · B5: la spunta di una runa elementale vale per l'arma su cui si preme, non per ogni arma con la stessa runa.
 * Scenario: spada lunga e pugnale, entrambi con la runa fiammeggiante; si spegne il fuoco sul pugnale (nemico immune) e la spada deve restare accesa.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem, type WeaponRunes } from '../types';
import { ancestries, classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { activeElementalDice, activeElementalTypes, activeRunesOf, toggleRuneOf } from './conditionalDamage';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { itemKey } from './equipmentInstance';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const entry = (name: string, instanceId: string): EquippedItem => ({
    id: weapon(name).id, instanceId, name, quantity: 1, wielded: true, runes: { potencyRune: 1, propertyRunes: ['flaming'] },
} as unknown as EquippedItem);
const build = (active: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    equipment: [entry('Longsword', 'spada'), entry('Dagger', 'pugnale')], activeConditionalDamage: active,
} as unknown as Character);
const text = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!;
    expect(item, instanceId).toBeDefined();
    return getStrikeLine(c, item, { language: 'en', t: k => k }).damageText;
};
const apply = (c: Character, active: string[]): Character => ({ ...c, activeConditionalDamage: active });

describe('lotto G0 · B5: runa elementale accesa per arma', () => {
    it('accesa sul pugnale: il pugnale mostra il d6 di fuoco, la spada no', () => {
        const base = build([]);
        const on = toggleRuneOf(base.activeConditionalDamage, 'pugnale', 'flaming', ['spada']);
        const c = apply(base, on);
        expect(text(c, 'pugnale')).toMatch(/fire/);
        expect(text(c, 'spada')).not.toMatch(/fire/);
    });
    it('due armi accese, si spegne solo il pugnale: la spada resta accesa', () => {
        let active = toggleRuneOf([], 'spada', 'flaming', ['pugnale']);
        active = toggleRuneOf(active, 'pugnale', 'flaming', ['spada']);
        expect(text(build(active), 'spada')).toMatch(/fire/);
        expect(text(build(active), 'pugnale')).toMatch(/fire/);
        active = toggleRuneOf(active, 'pugnale', 'flaming', ['spada']);
        expect(text(build(active), 'pugnale')).not.toMatch(/fire/);
        expect(text(build(active), 'spada')).toMatch(/fire/);
    });
    it('scheda salvata prima del lotto (voce senza chiave): vale per entrambe, e si spegne su una sola senza toccare l\'altra', () => {
        const legacy = build(['flaming']);
        expect(text(legacy, 'spada')).toMatch(/fire/);
        expect(text(legacy, 'pugnale')).toMatch(/fire/);
        const off = toggleRuneOf(legacy.activeConditionalDamage, 'pugnale', 'flaming', ['spada']);
        expect(off).not.toContain('flaming');
        expect(text(apply(legacy, off), 'pugnale')).not.toMatch(/fire/);
        expect(text(apply(legacy, off), 'spada')).toMatch(/fire/);
    });
    it('la formula che si tira (finestra dei dadi): +1d6 sulla spada accesa, nulla sul pugnale spento; i colori dei dadi seguono', () => {
        const c = build(toggleRuneOf([], 'spada', 'flaming', ['pugnale']));
        const rolled = (key: string, name: string) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === key)!;
            const runes = (item as { runes?: WeaponRunes }).runes;
            return {
                damage: buildWeaponStrikeViews(c, item.weaponData as never, item as unknown as EquippedItem, item.isTwoHanded, r => activeElementalDice(r, c.activeConditionalDamage, key)).view.damage,
                types: activeElementalTypes(runes, c.activeConditionalDamage, key),
                name,
            };
        };
        expect(rolled('spada', 'Longsword').damage).toMatch(/\+1d6/);
        expect(rolled('spada', 'Longsword').types).toEqual(['fire']);
        expect(rolled('pugnale', 'Dagger').damage).not.toMatch(/1d6/);
        expect(rolled('pugnale', 'Dagger').types).toEqual([]);
    });
    it('le voci di un\'arma non si leggono per un\'altra, anche con id che iniziano allo stesso modo', () => {
        expect(activeRunesOf(['pugnale|flaming', 'spada|frost'], 'spada')).toEqual(['frost']);
        expect(activeRunesOf(['pugnale-2|flaming'], 'pugnale')).toEqual([]);
        expect(itemKey({ id: 'x', instanceId: 'spada' })).toBe('spada');
    });
});
