import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { getLightMortarStats } from './inventorLightMortar';

const make = (feature: string, level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level,
        classSpecializationId: getClassFeatureByName(feature)!.id, ...extra,
    } as Character);

const swordEntry = (): EquippedItem => ({
    id: getWeapons().find(w => w.name === 'Longsword')!.id, instanceId: 'sword', name: 'Longsword', bulk: 1, invested: false, worn: false, wielded: { hands: 1 },
}) as unknown as EquippedItem;

describe('Offensive Boost su armatura e mortaio', () => {
    const fist = { name: 'Fist', traits: ['agile'], category: 'unarmed', range: null };
    // il Colpo di un'arma porta la voce dello zaino da cui è fatto (`instanceId`): la scelta è quella voce (QA E1-8)
    const sword = { instanceId: 'sword', name: 'Longsword', traits: [], category: 'martial', range: null };
    const bow = { instanceId: 'bow', name: 'Shortbow', traits: [], category: 'simple', range: 60 };

    it('armatura: pugni sempre, arma scelta solo se scelta, mai a distanza', () => {
        const c = make('Armor Innovation', 9, { inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'sword' }, equipment: [swordEntry()] });
        expect(getClassFeatureStrikeDamage(c, fist).dice).toContainEqual(expect.objectContaining({ dice: '1d6', damageType: 'fire' }));
        expect(getClassFeatureStrikeDamage(c, sword).dice.some(d => d.name === 'Offensive Boost')).toBe(true);
        expect(getClassFeatureStrikeDamage(c, { ...sword, instanceId: 'other' }).dice.some(d => d.name === 'Offensive Boost')).toBe(false);
        expect(getClassFeatureStrikeDamage(c, bow).dice.some(d => d.name === 'Offensive Boost')).toBe(false);
    });

    it('armatura: niente sotto il 9° livello o senza tipo scelto', () => {
        expect(getClassFeatureStrikeDamage(make('Armor Innovation', 8, { inventorWeaponChoices: { offensiveBoost: 'fire' } }), fist).dice).toEqual([]);
        expect(getClassFeatureStrikeDamage(make('Armor Innovation', 9), fist).dice).toEqual([]);
    });

    it('innovazione arma: i pugni non ricevono il potenziamento', () => {
        const c = make('Weapon Innovation', 9, { inventorWeaponChoices: { offensiveBoost: 'fire' } });
        expect(getClassFeatureStrikeDamage(c, fist).dice.some(d => d.name === 'Offensive Boost')).toBe(false);
    });

    it('mortaio leggero: il Lancio riceve 1d6 dal liv. 9', () => {
        const light = (level: number) => make('Light Mortar Innovation', level, { inventorWeaponChoices: { offensiveBoost: 'acid' } });
        expect(getLightMortarStats(light(9)).launchBoost).toEqual({ dice: '1d6', damageType: 'acid' });
        expect(getLightMortarStats(light(8)).launchBoost).toBeUndefined();
    });
});

describe('Inventor Weapon Expertise: specializzazione critica', () => {
    it('solo l\'arma innovazione, dal 5° livello', async () => {
        const { hasInnovationCritSpec } = await import('./inventorWeapon');
        const w = make('Weapon Innovation', 5);
        expect(hasInnovationCritSpec(w, { innovation: true })).toBe(true);
        expect(hasInnovationCritSpec(w, { innovation: false })).toBe(false);
        expect(hasInnovationCritSpec(make('Weapon Innovation', 4), { innovation: true })).toBe(false);
        expect(hasInnovationCritSpec(make('Armor Innovation', 5), { innovation: true })).toBe(false);
    });
});

describe('Offensive Boost sul costrutto', () => {
    it('gli attacchi del costrutto ricevono 1d6 dal liv. 9 con tipo scelto', async () => {
        const { calculateConstructStats } = await import('./inventorConstruct');
        const c = make('Construct Innovation', 9, { inventorWeaponChoices: { offensiveBoost: 'cold' } });
        const stats = calculateConstructStats(c)!;
        expect(stats.attacks.every(a => a.boost?.damageType === 'cold' && a.boost.dice === '1d6')).toBe(true);
        expect(calculateConstructStats(make('Construct Innovation', 8, { inventorWeaponChoices: { offensiveBoost: 'cold' } }))!.attacks[0].boost).toBeUndefined();
    });
});

describe('Distracting Explosion: armi potenziate', () => {
    it('armatura: pugni più arma scelta; niente prima del 9° livello', async () => {
        const { getBoostedMeleeStrikeEntries } = await import('./inventorWeapon');
        const c = make('Armor Innovation', 10, { inventorWeaponChoices: { offensiveBoost: 'fire', armorBoostWeapon: 'sword' }, equipment: [swordEntry()] });
        expect(getBoostedMeleeStrikeEntries(c)).toEqual({ unarmed: true, weapons: [expect.objectContaining({ instanceId: 'sword' })] });
        expect(getBoostedMeleeStrikeEntries(make('Armor Innovation', 8, { inventorWeaponChoices: { offensiveBoost: 'fire' } }))).toEqual({ unarmed: false, weapons: [] });
    });
});
