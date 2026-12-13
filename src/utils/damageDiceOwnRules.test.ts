/**
 * Lotto F1 (DamageDice, K16): il danno proprio dell'arma scritto come `{item|_id}-damage` (le armi magiche), i dadi senza predicato (danno extra fisso del Colpo) e il danno
 * proprio della munizione caricata (`{item|id}-ranged-damage`).
 * Description: Godsbreath Bow «On a successful Strike, it deals an additional 1d6 bludgeoning damage»; Mammoth Bow «deals 2d6 additional piercing damage»;
 * Rhino Shot «On a successful Strike, the attack deals an additional 2d6 force damage»; Elemental Ammunition «dealing 2d4 persistent fire damage ... in addition to the damage
 * the attack normally deals».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getLoadedAmmoDamageModifiers, compatibleAmmoOptions } from './loadedAmmo';
import { splitExtraDamage } from './weaponCustomOptions';
import { getWeaponOwnRuleModifiers, isWeaponOwnDamageRule, weaponAlwaysOnDamage } from './weaponOwnRules';

const weapon = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const gear = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear ${name} not found`);
    return g;
};
const wielded = (name: string, instanceId: string): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 2 as const } });
const ammo = (name: string, instanceId: string, quantity = 5): EquippedItem => ({ id: gear(name).id, instanceId, name, bulk: 0, quantity });
const build = (equipment: EquippedItem[], loadedAmmo?: Record<string, string>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 18, equipment, ...(loadedAmmo ? { loadedAmmo } : {}) } as unknown as Character);
const rulesOf = (name: string) => (weapon(name).rules ?? []) as Array<Record<string, unknown>>;

describe('F1: armi con `{item|_id}-damage`', () => {
    it('le regole delle armi magiche sono lette come danno proprio (prima solo `{item|id}-damage`)', () => {
        for (const name of ['Boastful Hunter', 'Godsbreath Bow', 'Mammoth Bow', "Hyldarf's Fang", 'Azarim']) {
            expect(rulesOf(name).filter(r => r.key === 'DamageDice').every(isWeaponOwnDamageRule), name).toBe(true);
        }
    });

    it('Dwarven Thrower: il dado e\' scritto `diceSize` nei dati, la regola vale 1d8 contro i giganti (spunta)', () => {
        const mods = getWeaponOwnRuleModifiers(weapon('Dwarven Thrower'));
        expect(mods.map(m => m.dice)).toContain('1d8');
    });

    it('Boastful Hunter: 1d6 contro gli animali e 1d6 sanguinamento persistente SOLO sul critico: due voci, nessuna sempre attiva', () => {
        const mods = getWeaponOwnRuleModifiers(weapon('Boastful Hunter'));
        const dice = mods.find(m => m.dice === '1d6' && m.critical === undefined);
        const bleed = mods.find(m => m.critical === true);
        expect(mods).toHaveLength(2);
        expect(dice?.conditions).toEqual(['target:trait:animal']);
        // persistent: a piece of the persistent roll, never `dice` of the damage formula
        expect(bleed).toMatchObject({ persistent: true, persistentDice: '1d6', damageType: 'bleed', critical: true, conditions: ['target:trait:animal'] });
        expect(bleed?.dice).toBeUndefined();
    });

    // Changed in lotto H7: the ammunition's «2 splash fire» is now read too, as the Strike's own «Splash damage» roll (a piece `splash`, never `dice`, never in the total): two own rules, the
    // persistent dice and the splash, instead of one (Player Core, «Splash Trait»: not multiplied on a critical hit)
    it('Elemental Ammunition: i 2 danni ad area (splash) sono un tiro a parte e non entrano nel totale del Colpo', () => {
        const own = (gear('Elemental Ammunition (Moderate, Fire)').rules as Array<Record<string, unknown>>).filter(isWeaponOwnDamageRule);
        expect(own).toHaveLength(2);
        expect(own.map(r => r.category ?? r.damageCategory).sort()).toEqual(['persistent', 'splash']);
    });

    it('Hyldarf\'s Fang: 2d6 fuoco sempre sul Colpo (danno extra fisso, non una spunta); il persistente 3d10 solo sul critico e\' una spunta a parte', () => {
        expect(weaponAlwaysOnDamage(rulesOf("Hyldarf's Fang"))).toEqual([{ amount: '2d6', damageType: 'fire' }]);
        const mods = getWeaponOwnRuleModifiers(weapon("Hyldarf's Fang"));
        expect(mods.filter(m => !m.persistent && m.dice)).toEqual([]);
        expect(mods.find(m => m.persistent)).toMatchObject({ persistentDice: '3d10', damageType: 'fire', critical: true });
    });

    it('un dado con predicato (Azarim, Gloom Blade) non e\' mai danno fisso', () => {
        expect(weaponAlwaysOnDamage(rulesOf('Azarim'))).toEqual([]);
        expect(weaponAlwaysOnDamage(rulesOf('Gloom Blade'))).toEqual([]);
        // il dado critico senza predicato (Bloodletting Kukri: solo sul critico) neppure
        expect(weaponAlwaysOnDamage(rulesOf('Bloodletting Kukri'))).toEqual([]);
    });

    it.each([['Godsbreath Bow', '1d6', 'bludgeoning'], ['Mammoth Bow', '2d6', 'piercing'], ['Lionfish Spear (Greater)', '1d6', 'poison'], ['Bottled Sunlight (Moderate)', '2d4', 'fire']])(
        '%s: il Colpo porta %s %s come danno extra fisso (letto da tiro e carta)', (name, amount, damageType) => {
            const c = build([wielded(name, 'w1')]);
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w1') as { customization?: unknown; ruleExtraDamage?: Array<{ amount: string; damageType: string }> };
            // un campo separato dalle opzioni del giocatore (mai in `customization`), letto dal tiro e dal dettaglio
            expect(item.ruleExtraDamage?.map(e => ({ amount: e.amount, damageType: e.damageType }))).toEqual([{ amount, damageType }]);
            expect(item.customization).toBeUndefined();
            expect(splitExtraDamage(undefined, item.ruleExtraDamage as never).dice).toEqual([{ dice: amount, damageType }]);
            // nessuna spunta duplicata sulla carta
            expect(getWeaponOwnRuleModifiers(weapon(name)).filter(m => m.dice === amount && !m.persistent)).toEqual([]);
        });

    it('un\'arma senza regole proprie non riceve danno extra', () => {
        const c = build([wielded('Longsword', 'w1')]);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w1') as { ruleExtraDamage?: unknown[] };
        expect(item.ruleExtraDamage ?? []).toEqual([]);
    });

    it('giro apri-salva delle opzioni: il danno della regola non si salva e non raddoppia (Hyldarf\'s Fang resta 2d6, non 4d6)', () => {
        type StrikeItem = { instanceId?: string; customization?: unknown; ruleExtraDamage?: Array<{ id: string; amount: string }> };
        const shownOf = (c: Character) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as StrikeItem).instanceId === 'w1') as unknown as EquippedItem & StrikeItem;
        const dice = (c: Character) => {
            const s = shownOf(c);
            return splitExtraDamage(s.customization as never, s.ruleExtraDamage as never);
        };
        let c = build([{ ...wielded("Hyldarf's Fang", 'w1'), customization: { extraDamage: [{ id: 'mine', amount: '3', damageType: 'fire' }] } } as EquippedItem]);
        for (let round = 0; round < 3; round++) {
            // the weapon card passes the Strike item to the options window, which saves it with `ruleExtraDamage` dropped (buildUpdatedItem)
            const saved = { ...shownOf(c), ruleExtraDamage: undefined } as EquippedItem;
            c = { ...c, equipment: c.equipment.map(e => (e.instanceId === 'w1' ? saved : e)) };
        }
        expect(dice(c)).toEqual({ dice: [{ dice: '2d6', damageType: 'fire' }], flat: [{ value: 3, damageType: 'fire' }] });
        expect(c.equipment[0].customization).toEqual({ extraDamage: [{ id: 'mine', amount: '3', damageType: 'fire' }] });
        expect(shownOf(c).ruleExtraDamage?.map(e => [e.id, e.amount])).toEqual([['rule-0', '2d6']]);
        // any OTHER writer that spreads the Strike item into the equipment WITHOUT dropping it cannot double it either: the field is overwritten from the rules every time
        for (let round = 0; round < 3; round++) c = { ...c, equipment: c.equipment.map(e => (e.instanceId === 'w1' ? { ...shownOf(c) } as EquippedItem : e)) };
        expect(dice(c)).toEqual({ dice: [{ dice: '2d6', damageType: 'fire' }], flat: [{ value: 3, damageType: 'fire' }] });
        // a weapon with only the rule's damage: no customization at all
        expect(shownOf(build([wielded('Godsbreath Bow', 'w1')])).customization).toBeUndefined();
    });

    it('il danno extra fisso si somma a quello scritto dal giocatore sulla carta (non lo sostituisce)', () => {
        const base = wielded('Godsbreath Bow', 'w1');
        const c = build([{ ...base, customization: { extraDamage: [{ id: 'mine', amount: '3', damageType: 'fire' }] } } as EquippedItem]);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w1') as { customization?: { extraDamage?: Array<{ id: string }> }; ruleExtraDamage?: Array<{ id: string }> };
        expect(item.customization?.extraDamage?.map(e => e.id)).toEqual(['mine']);
        expect(item.ruleExtraDamage?.map(e => e.id)).toEqual(['rule-0']);
    });
});

describe('F1: munizione caricata con danno proprio', () => {
    const bowKit = [wielded('Longbow', 'w-bow'), ammo('Rhino Shot', 'a-rhino'), ammo('Elemental Ammunition (Moderate, Fire)', 'a-fire'), ammo('Gravebane Ammunition', 'a-grave')];

    it('le munizioni con danno proprio si possono caricare nell\'arco', () => {
        expect(compatibleAmmoOptions(build(bowKit), weapon('Longbow')).sort()).toEqual(['a-fire', 'a-grave', 'a-rhino']);
    });

    it('Rhino Shot caricata: 2d6 forza come spunta sul Colpo di quell\'arma', () => {
        const c = build(bowKit, { 'w-bow': 'a-rhino' });
        const mods = getLoadedAmmoDamageModifiers(c, 'w-bow', weapon('Longbow'));
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ dice: '2d6', diceType: 'force', source: 'Rhino Shot' });
    });

    it('Elemental Ammunition (Moderate, Fire): 2d4 fuoco PERSISTENTE, un promemoria che non entra nel totale', () => {
        const c = build(bowKit, { 'w-bow': 'a-fire' });
        const mods = getLoadedAmmoDamageModifiers(c, 'w-bow', weapon('Longbow'));
        // Lotto H7: two pieces, the persistent one and the «2 splash fire» (a `splash` piece with the number as `bonus`, merged later into the «Splash damage» roll): neither is a die of the total
        expect(mods).toHaveLength(2);
        const persistent = mods.find(m => m.persistent)!;
        const splash = mods.find(m => m.splash)!;
        expect(persistent).toMatchObject({ persistent: true, persistentDice: '2d4', damageType: 'fire', bonus: 0 });
        expect(splash).toMatchObject({ splash: true, bonus: 2, damageType: 'fire' });
        expect(mods.every(m => m.dice === undefined)).toBe(true);
        expect(splash.persistent).toBeUndefined();
    });

    it('non caricata, o caricata in un\'altra arma: nessun danno della munizione', () => {
        const c = build(bowKit);
        expect(getLoadedAmmoDamageModifiers(c, 'w-bow', weapon('Longbow'))).toEqual([]);
        const other = build([...bowKit, wielded('Sling', 'w-sling')], { 'w-bow': 'a-rhino' });
        expect(getLoadedAmmoDamageModifiers(other, 'w-sling', weapon('Sling'))).toEqual([]);
    });

    it('una munizione che non entra nel lanciatore (Ammunition round in un arco) non da nulla anche se scelta', () => {
        const c = build([...bowKit, ammo('Eroding Bullet', 'a-bullet')], { 'w-bow': 'a-bullet' });
        const mods = getLoadedAmmoDamageModifiers(c, 'w-bow', weapon('Longbow'));
        expect(mods.every(m => m.source !== 'Eroding Bullet')).toBe(true);
    });
});
