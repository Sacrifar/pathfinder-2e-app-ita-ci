import { describe, expect, it } from 'vitest';
import {
    applyWeaponCustomOptions,
    buildExtraDamageAmount,
    EXTRA_DAMAGE_TYPES,
    getCustomTraitLabels,
    hasCustomWeaponOptions,
    knownTraitSlug,
    parseDamageAmount,
    PROFICIENCY_OVERRIDE_ORDER,
    splitFreeTraitText,
    splitExtraDamage,
    stepDieSize,
    clampIncreaseDiceSteps,
    getLargeWeaponBulk,
    getLargeWeaponPriceMultiplier,
    isLargeWeaponClumsy,
    partitionExtraFlat,
} from './weaponCustomOptions';
import { localizeSpellDamage } from './spellText';

const weapon = { damage: '1d6', traits: ['agile', 'finesse', 'two-hand-d8'] };

describe('parseDamageAmount', () => {
    it('legge dadi e flat, rifiuta il resto', () => {
        expect(parseDamageAmount('2d6')).toEqual({ kind: 'dice', count: 2, size: 6 });
        expect(parseDamageAmount(' 1D8 ')).toEqual({ kind: 'dice', count: 1, size: 8 });
        expect(parseDamageAmount('3')).toEqual({ kind: 'flat', value: 3 });
        expect(parseDamageAmount('-2')).toEqual({ kind: 'flat', value: -2 });
        expect(parseDamageAmount('0')).toBeNull();
        expect(parseDamageAmount('0d6')).toBeNull();
        expect(parseDamageAmount('abc')).toBeNull();
        expect(parseDamageAmount('')).toBeNull();
        expect(parseDamageAmount(undefined)).toBeNull();
    });
});

describe('stepDieSize', () => {
    it('sale e scende lungo d4..d12 con limiti', () => {
        expect(stepDieSize(6, 1)).toBe(8);
        expect(stepDieSize(6, 2)).toBe(10);
        expect(stepDieSize(10, 3)).toBe(12);
        expect(stepDieSize(4, -1)).toBe(4);
        expect(stepDieSize(7, 1)).toBe(7);
    });
    it('clampa i passi 0..3', () => {
        expect(clampIncreaseDiceSteps(9)).toBe(3);
        expect(clampIncreaseDiceSteps(-2)).toBe(0);
        expect(clampIncreaseDiceSteps(undefined)).toBe(0);
    });
});

describe('applyWeaponCustomOptions', () => {
    it('senza personalizzazione restituisce la stessa arma', () => {
        expect(applyWeaponCustomOptions(weapon, undefined)).toBe(weapon);
        expect(applyWeaponCustomOptions(weapon, {})).toBe(weapon);
        expect(applyWeaponCustomOptions(weapon, { bonusDamage: 2, isLarge: true, bulkOverride: 1 })).toBe(weapon);
        expect(hasCustomWeaponOptions({ bonusAttack: 1 })).toBe(false);
    });
    it('Increase Dice alza il dado e il two-hand', () => {
        const result = applyWeaponCustomOptions(weapon, { increaseDiceSteps: 1 });
        expect(result.damage).toBe('1d8');
        expect(result.traits).toContain('two-hand-d10');
    });
    it('tratti liberi: il testo resta verbatim, solo i tratti noti entrano nel calcolo', () => {
        const result = applyWeaponCustomOptions(weapon, { extraTraits: ['(Enchanting Shot) ◇◇', 'Reach', 'agile', 'Deadly d10'] });
        expect(result.customTraitLabels).toEqual(['(Enchanting Shot) ◇◇', 'Reach', 'agile', 'Deadly d10']);
        expect(result.traits).toEqual(['agile', 'finesse', 'two-hand-d8', 'reach', 'deadly-d10']);
        expect(result.customTraitSlugs).toEqual(['reach', 'agile', 'deadly-d10']);
    });
    it('un testo non riconosciuto come tratto non tocca i tratti dell arma', () => {
        const result = applyWeaponCustomOptions(weapon, { extraTraits: ['(Enchanting Shot) ◇◇', 'Pippo'] });
        expect(result.traits).toEqual(weapon.traits);
        expect(result.customTraitSlugs).toEqual([]);
        expect(knownTraitSlug('(Enchanting Shot) ◇◇')).toBeUndefined();
        expect(knownTraitSlug('Two-Hand d8')).toBe('two-hand-d8');
    });
    it('un parametro improprio resta visibile senza finire nei tratti attivi', () => {
        const result = applyWeaponCustomOptions({ damage: '1d6', traits: [], customTraitLabels: ['filo di Luna'] },
            { extraTraits: ['agile-5', 'filo di Luna', 'reach 10'] });
        expect(result.customTraitLabels).toEqual(['filo di Luna', 'agile-5', 'reach 10']);
        expect(result.traits).toEqual(['reach-10']);
    });
    it('splitFreeTraitText: una voce per virgola, senza vuote', () => {
        expect(splitFreeTraitText(' (Enchanting Shot) ◇◇ , Magical,, ')).toEqual(['(Enchanting Shot) ◇◇', 'Magical']);
        expect(getCustomTraitLabels({ extraTraits: [' A ', 'A', '', 'B'] })).toEqual(['A', 'B']);
    });
    it('Proficiency Override produce l\'indice 0-4', () => {
        expect(applyWeaponCustomOptions(weapon, { proficiencyOverride: 'trained' }).proficiencyIndexOverride).toBe(1);
        expect(applyWeaponCustomOptions(weapon, { proficiencyOverride: 'master' }).proficiencyIndexOverride).toBe(3);
        expect(applyWeaponCustomOptions(weapon, { proficiencyOverride: 'legendary' }).proficiencyIndexOverride).toBe(4);
    });
});

describe('extra damage', () => {
    it('divide dadi e flat, ignora le voci non valide', () => {
        const split = splitExtraDamage({
            extraDamage: [
                { id: 'a', amount: '1d6', damageType: 'fire' },
                { id: 'b', amount: '3', damageType: 'cold' },
                { id: 'c', amount: 'x', damageType: 'fire' },
                { id: 'd', amount: '2d4', damageType: '' },
            ],
        });
        expect(split.dice).toEqual([{ dice: '1d6', damageType: 'fire' }]);
        expect(split.flat).toEqual([{ value: 3, damageType: 'cold' }]);
        expect(splitExtraDamage(undefined)).toEqual({ dice: [], flat: [] });
    });
    it('quantita + tipo di extra: bonus piatto oppure N dadi dX', () => {
        expect(buildExtraDamageAmount(3, 'bonus')).toBe('3');
        expect(buildExtraDamageAmount(2, 'd6')).toBe('2d6');
        expect(buildExtraDamageAmount(1, 'd12')).toBe('1d12');
        expect(buildExtraDamageAmount(0, 'd6')).toBeNull();
        expect(buildExtraDamageAmount(0, 'bonus')).toBeNull();
        expect(buildExtraDamageAmount(NaN, 'bonus')).toBeNull();
    });
    it('i tipi di danno del Remaster più la precisione, in ordine alfabetico (Player Core p. 409)', () => {
        expect(EXTRA_DAMAGE_TYPES).toEqual([
            'acid', 'bludgeoning', 'cold', 'electricity', 'fire', 'force', 'mental', 'piercing', 'poison', 'precision', 'slashing', 'sonic', 'spirit', 'vitality', 'void',
        ]);
    });
    it('il danno extra di precisione si somma al Colpo e la sua voce resta distinta', () => {
        const { flat } = splitExtraDamage({ extraDamage: [{ id: 'p', amount: '2', damageType: 'precision' }] });
        expect(partitionExtraFlat(flat, 'piercing')).toEqual({ same: [{ value: 2, damageType: 'precision' }], other: [] });
    });
    it('una riga salvata con una voce non più offerta conta ancora, con il suo nome', () => {
        const saved = ['holy', 'unholy', 'nonlethal', 'physical', 'positive'];
        const customization = { extraDamage: saved.map(damageType => ({ id: damageType, amount: '2', damageType })) };
        const { flat } = splitExtraDamage(customization);
        expect(flat.map(f => f.damageType)).toEqual(saved);
        // «fisico» resta il danno del Colpo; gli altri restano distinti
        const parts = partitionExtraFlat(flat, 'piercing');
        expect(parts.same.map(f => f.damageType)).toEqual(['physical']);
        expect(parts.other.map(f => f.damageType)).toEqual(['holy', 'unholy', 'nonlethal', 'positive']);
        expect(saved.map(type => localizeSpellDamage(type, 'it'))).toEqual(['sacro', 'sacrilego', 'non letale', 'fisico', 'positivo']);
    });
    it('la competenza forzata offre solo Trained..Legendary', () => {
        expect(PROFICIENCY_OVERRIDE_ORDER).toEqual(['trained', 'expert', 'master', 'legendary']);
    });
});

describe('arma Large (Player Core, Items and Sizes)', () => {
    it('raddoppia l\'ingombro: Light diventa 1, Negligible diventa L, interi x2', () => {
        expect(getLargeWeaponBulk(0.1)).toBe(1);
        expect(getLargeWeaponBulk(0)).toBe(0.1);
        expect(getLargeWeaponBulk(1)).toBe(2);
        expect(getLargeWeaponBulk(2)).toBe(4);
    });
    it('costo x2', () => {
        expect(getLargeWeaponPriceMultiplier()).toBe(2);
    });
    it('clumsy 1 solo per creature Small/Medium', () => {
        expect(isLargeWeaponClumsy('small')).toBe(true);
        expect(isLargeWeaponClumsy('medium')).toBe(true);
        expect(isLargeWeaponClumsy(undefined)).toBe(true);
        expect(isLargeWeaponClumsy('large')).toBe(false);
        expect(isLargeWeaponClumsy('huge')).toBe(false);
    });
});
