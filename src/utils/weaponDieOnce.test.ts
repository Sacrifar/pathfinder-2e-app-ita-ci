/**
 * Difetti 4g1, punto 7: il dado dell'arma cresce una volta sola, e il limite di Destrezza ha un solo calcolo.
 * Player Core, «Increasing Die Size»: «You can't increase your weapon damage die size more than once.»
 */
import { describe, expect, it } from 'vitest';
import { classes } from '../data';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { equipArmorFromInventory } from './defenseEquip';
import { getEquippedStrikeItems } from './strikeData';
import { calculateWeaponDamage, getAcDexCap, getWeaponDamageParts } from './pf2e-math';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { applyWeaponInnovation } from './inventorWeapon';
import { alterStrike } from './grantedStrikeAlterations';
import { applyMonkStrikeAlterations } from './monkStrikeAlterations';
import { getAC } from './sheetStats';
import { getArmorClassBreakdown } from './armorClassBreakdown';
import { calculateConditionPenalties } from './conditionModifiers';
import { buildPrintPage1 } from './printSheet';
import type { CustomEffect } from '../types/customPack';

const classId = (name: string) => classes.find(c => c.name === name)!.id;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const feat = (featId: string, level = 1) => ({ featId, level, source: 'class', slotType: 'class' }) as CharacterFeat;
const PHARASMA = 'deity-pharasma'; // arma favorita: Pugnale

function wielder(cls: string, second: string | undefined, name: string, extra: Partial<Character> = {}, hands: 1 | 2 = 1): Character {
    const def = weapon(name);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classId(cls), level: 6, ...(second ? { secondaryClassId: classId(second) } : {}),
        variantRules: { ...createEmptyCharacter().variantRules, dualClass: !!second },
        equipment: [{ id: def.id, instanceId: 'w', name, bulk: def.bulk, wielded: { hands } } as EquippedItem], ...extra,
    } as Character);
}
/** Il dado che scheda, tiro e stampa usano per l'arma impugnata */
function dice(c: Character) {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w')!;
    const sheet = getWeaponDamageParts(c, item.weaponData, item.isTwoHanded, item as never)!;
    const print = buildPrintPage1(c, 'en').strikes;
    const row = [...print.melee, ...print.ranged].find(r => r.name === item.weaponData.name)!;
    expect(JSON.stringify(row)).toContain(`${sheet.diceCount}d${sheet.die}`);
    return sheet.die;
}

describe('il dado dell\'arma cresce una volta sola', () => {
    it.each([
        ['Campione + Esemplare', 'Champion', 'Exemplar', []],
        ['Esemplare + Campione', 'Exemplar', 'Champion', []],
        ['Chierico con Deadly Simplicity (slug) + Esemplare', 'Cleric', 'Exemplar', [feat('deadly-simplicity')]],
        ['Chierico con Deadly Simplicity (_id) + Esemplare', 'Cleric', 'Exemplar', [feat('DfLkIIg2reyYW3a8')]],
        ['solo Campione', 'Champion', undefined, []],
        ['solo Esemplare', 'Exemplar', undefined, []],
        ['solo Chierico con Deadly Simplicity', 'Cleric', undefined, [feat('deadly-simplicity')]],
    ] as const)('Pugnale arma favorita, %s: 1d4 → 1d6', (_label, cls, second, feats) => {
        const c = wielder(cls, second, 'Dagger', { deityId: PHARASMA, feats: [...feats] });
        expect(dice(c)).toBe(6);
        expect(dice(prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character))).toBe(6);
        expect(dice(recalculateCharacter({ ...recalculateCharacter({ ...c, level: 1 }), level: 6 }))).toBe(6);
    });

    it('nessuna fonte: il dado del catalogo; Esemplare con l\'arma non favorita: un passo', () => {
        expect(dice(wielder('Fighter', undefined, 'Dagger'))).toBe(4);
        expect(dice(wielder('Champion', 'Exemplar', 'Mace', { deityId: PHARASMA }))).toBe(8);
        expect(dice(wielder('Champion', 'Exemplar', 'Longsword', { deityId: PHARASMA }))).toBe(8);
    });

    it('Umbone in Everstand Stance con Shield Warfare: 1d8, come con uno solo dei due', () => {
        const shield = getShields().find(s => s.name === 'Steel Shield')!.id;
        const die = (stance: boolean, warfare: boolean, extra: Partial<Character> = {}) => calculateWeaponDamage(recalculateCharacter({
            ...createEmptyCharacter(), classId: classId('Fighter'), level: 6, equippedShield: shield,
            feats: [feat('everstand-stance'), ...(warfare ? [feat('shield-warfare')] : [])], ...(stance ? { activeFighterStance: 'everstand-stance' } : {}), ...extra,
        } as Character), weapon('Shield Boss')).match(/^1d(\d+)/)![1];
        expect([die(false, false), die(true, false), die(false, true), die(true, true)]).toEqual(['6', '8', '8', '8']);
    });

    it('la presa a due mani cambia il dado, non lo aumenta: il passo resta uno', () => {
        // Bastone 1d4, two-hand d8
        expect(dice(wielder('Fighter', undefined, 'Staff', {}, 2))).toBe(8);
        expect(dice(wielder('Exemplar', undefined, 'Staff', {}, 2))).toBe(10);
        expect(dice(wielder('Exemplar', undefined, 'Staff'))).toBe(6);
    });

    it('le modifiche dell\'Inventore: «this modification isn\'t cumulative with complex simplicity»', () => {
        const inventor = (...names: string[]) => ({
            ...createEmptyCharacter(), classId: classId('Inventor'), level: 15, inventorWeaponChoices: {},
            inventorModifications: names.map((name, i) => ({ name, level: [1, 7, 15][i] })),
        }) as unknown as Character;
        const altered = applyWeaponInnovation(inventor(), weapon('Club'));
        expect(altered.damage).toBe('1d6');
        const exemplar = wielder('Exemplar', undefined, 'Club');
        const die = (w: typeof altered, two = false) => getWeaponDamageParts(exemplar, w, two)!.die;
        const raised = { ...altered, damage: '1d8', dieIncreased: true };
        expect([die(altered), die(raised)]).toEqual([8, 8]);
        // Dynamic Weighting segue il dado già aumentato: nelle due mani l'aumento c'è già
        const heavy = { ...raised, traits: ['two-hand-d10'], twoHandDieIncreased: true };
        expect([die(heavy, true), die({ ...heavy, twoHandDieIncreased: undefined }, true)]).toEqual([10, 12]);
    });

    it('le altre fonti lasciano il segno: Diamond Fists non sale su un dado già aumentato', () => {
        const strike = { ...weapon('Fist'), id: 'granted-x', name: 'Horn', category: 'unarmed', damage: '1d6', traits: ['unarmed', 'forceful'] } as ReturnType<typeof weapon>;
        const monk = { ...createEmptyCharacter(), classId: classId('Monk'), level: 18, feats: [feat('diamond-fists', 18)] } as Character;
        expect(applyMonkStrikeAlterations(strike, monk)).toMatchObject({ damage: '1d8', dieIncreased: true });
        expect(applyMonkStrikeAlterations({ ...strike, dieIncreased: true }, monk).damage).toBe('1d6');
        const rule = { key: 'ItemAlteration', itemType: 'weapon', property: 'damage-dice-faces', mode: 'upgrade', predicate: ['item:slug:horn'] };
        const crunch = [{ rule, source: { kind: 'feat', slug: 'x', name: 'X' }, selections: {} }] as never;
        const facts = { toggles: new Set(), rollOptions: new Set(), choiceOptions: {}, toggleableOptions: new Set() } as never;
        expect(alterStrike(strike, 'horn', new Set(), crunch, facts)).toMatchObject({ damage: '1d8', dieIncreased: true });
        expect(alterStrike({ ...strike, dieIncreased: true }, 'horn', new Set(), crunch, facts).damage).toBe('1d6');
    });

    it('Dual-Handed Assault: la spunta non compare se il dado è già salito', () => {
        const tick = (second: string | undefined) => {
            const c = wielder('Fighter', second, 'Dagger', { feats: [feat('dual-handed-assault', 4)] });
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w')!;
            return getWeaponOptionalModifiers(c, item.weaponData, undefined, undefined, 'w', { hands: 1 }).some(m => m.id.endsWith('dual-handed-assault'));
        };
        expect([tick(undefined), tick('Exemplar')]).toEqual([true, false]);
    });
});

describe('limite di Destrezza dell\'armatura: un solo calcolo', () => {
    const buff = (value: number, minLevel?: number) => ({ customBuffs: [{ id: 'b', name: 'B', nameIt: 'B', effects: [{ kind: 'max-dex-cap', value, ...(minLevel ? { minLevel } : {}) } as CustomEffect] }] }) as Partial<Character>;
    function armored(extra: Partial<Character> = {}, armorName: string | null = 'Chain Mail', dex = 16): Character {
        const armor = armorName ? getArmor().find(a => a.name === armorName)! : undefined;
        const abilityScores = { ...createEmptyCharacter().abilityScores, dex };
        const base = {
            ...createEmptyCharacter(), classId: classId('Fighter'), level: 5, abilityScores,
            equipment: armor ? [{ id: armor.id, instanceId: 'a', name: armor.name, bulk: armor.bulk } as EquippedItem] : [], ...extra,
        } as Character;
        const worn = armor ? equipArmorFromInventory(recalculateCharacter(base), armor, 'a') : base;
        return { ...recalculateCharacter(worn), abilityScores };
    }
    const numbers = (c: Character) => {
        const armor = getArmor().find(a => a.id === c.equippedArmor);
        return {
            sheet: getAC(c, calculateConditionPenalties([])), print: buildPrintPage1(c, 'en').ac.total,
            window: armor ? getArmorClassBreakdown(c, armor, {}).total : undefined,
        };
    };
    const all = (n: number) => ({ sheet: n, print: n, window: n });

    it('Guerriero 5°, Des 16, Cotta di Maglia: 22; col limite +1 23, +2 24, +5 ancora 24 (Des +3)', () => {
        expect([undefined, 1, 2, 5].map(v => numbers(armored(v ? buff(v) : {})))).toEqual([all(22), all(23), all(24), all(24)]);
    });

    it('la caratteristica stampata segue il limite; tolto l\'effetto torna 22; sotto il suo livello non conta', () => {
        const c = armored(buff(2));
        expect(getAcDexCap(c)).toBe(3);
        expect(numbers(recalculateCharacter({ ...c, customBuffs: [] }) && { ...c, customBuffs: [] })).toEqual(all(22));
        expect(numbers(armored(buff(2, 6)))).toEqual(all(22));
        expect(numbers(armored(buff(2, 5)))).toEqual(all(24));
    });

    it('senza armatura non c\'è limite da alzare; un valore negativo non scende sotto 0', () => {
        expect(getAcDexCap(armored(buff(2), null))).toBe(99);
        expect(getAcDexCap(armored(buff(-4)))).toBe(0);
    });
});
