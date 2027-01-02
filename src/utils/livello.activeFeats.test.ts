/**
 * Lettori del possesso di un talento FUORI dal ricalcolo (weaponRange, strikeMap, rangerFeatEffects, rogueDailyResources,
 * rogueManualTicks, inventorConstruct, barbarianRagingResistance, sheetStats): devono usare i talenti EFFETTIVI
 * (getEffectiveFeats = attivi + livello della voce <= livello del PG), non il grezzo.
 *  (a) voce in slot 'archetype' con Archetipo Gratuito spento -> nessun effetto; acceso -> effetto.
 *  (b) voce con livello SOPRA quello del PG -> nessun effetto (la voce resta in `feats`); a livello pari -> effetto.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats, getShields, getArmor, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { hasFarShotFeat, hasStrongArmFeat } from './weaponRange';
import { hasAgileGrace, getPassiveMapStep } from './strikeMap';
import { hasAnimalStrengthActive } from './rangerFeatEffects';
import { hasPoisonWeapon, hasInspiredStratagem } from './rogueDailyResources';
import { hasDreadStriker, hasPowerfulSneak } from './rogueManualTicks';
import { hasConstructCompanion, getConstructStage } from './inventorConstruct';
import { getRagingResistanceValue } from './barbarianRagingResistance';
import { getAC } from './sheetStats';
import { calculateSavingThrow } from './pf2e-math';
import { calculateConditionPenalties } from './conditionModifiers';
import { setSituationToggle } from './situationalToggles';

const rawIdOf = (slug: string): string => {
    const f = getFeats().find(x => x.id === slug);
    expect(f?.rawId, `talento ${slug} nei dati`).toBeTruthy();
    return f!.rawId!;
};

const mk = (level: number, feats: CharacterFeat[], freeArchetype = false, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
    ...extra,
});
const entry = (featId: string, level: number, slotType: CharacterFeat['slotType'] = 'class'): CharacterFeat =>
    ({ featId, level, source: 'class', slotType });

interface Case {
    name: string;
    slug: string;
    /** livello della voce */
    entryLevel: number;
    /** livello del PG sotto la voce (>= soglia di livello propria del lettore) */
    low: number;
    has: (c: Character) => boolean;
}

const CASES: Case[] = [
    { name: 'weaponRange.hasFarShotFeat', slug: 'far-shot', entryLevel: 2, low: 1, has: hasFarShotFeat },
    { name: 'weaponRange.hasStrongArmFeat', slug: 'strong-arm', entryLevel: 2, low: 1, has: hasStrongArmFeat },
    { name: 'strikeMap.hasAgileGrace', slug: 'agile-grace', entryLevel: 10, low: 8, has: hasAgileGrace },
    { name: 'strikeMap.getPassiveMapStep (agile -3)', slug: 'agile-grace', entryLevel: 10, low: 8, has: c => getPassiveMapStep(c, ['agile']) === 3 },
    { name: 'rangerFeatEffects.hasAnimalStrengthActive', slug: 'animal-strength', entryLevel: 8, low: 6, has: hasAnimalStrengthActive },
    { name: 'rogueDailyResources.hasPoisonWeapon', slug: 'poison-weapon', entryLevel: 2, low: 1, has: hasPoisonWeapon },
    { name: 'rogueDailyResources.hasInspiredStratagem', slug: 'inspired-stratagem', entryLevel: 2, low: 1, has: hasInspiredStratagem },
    { name: 'rogueManualTicks.hasDreadStriker', slug: 'dread-striker', entryLevel: 10, low: 8, has: hasDreadStriker },
    { name: 'rogueManualTicks.hasPowerfulSneak', slug: 'powerful-sneak', entryLevel: 10, low: 8, has: hasPowerfulSneak },
    { name: 'inventorConstruct.hasConstructCompanion (Prototype Companion)', slug: 'prototype-companion', entryLevel: 2, low: 1, has: hasConstructCompanion },
    { name: 'inventorConstruct.getConstructStage (Advanced Construct Companion)', slug: 'advanced-construct-companion', entryLevel: 6, low: 4, has: c => getConstructStage(c) === 'advanced' },
    { name: 'barbarianRagingResistance.getRagingResistanceValue (Unstoppable Juggernaut: 8 + Cos)', slug: 'unstoppable-juggernaut', entryLevel: 20, low: 18, has: c => getRagingResistanceValue(c) === 8 },
];

describe.each(CASES)('$name', ({ slug, entryLevel, low, has }) => {
    const ids = [slug, rawIdOf(slug)];

    it.each(ids)('(a) slot archetipo (%s): Archetipo Gratuito spento -> nessun effetto, acceso -> effetto', featId => {
        const feats = [entry(featId, entryLevel, 'archetype')];
        expect(has(mk(entryLevel, feats, false))).toBe(false);
        expect(has(mk(entryLevel, feats, true))).toBe(true);
    });

    it.each(ids)('(b) voce sopra il livello del PG (%s): nessun effetto e voce che resta; a livello pari effetto', featId => {
        const feats = [entry(featId, entryLevel)];
        const below = mk(low, feats);
        expect(has(below)).toBe(false);
        expect(below.feats).toHaveLength(1);
        expect(has(mk(entryLevel, feats))).toBe(true);
    });
});

describe('sheetStats: Elegant Buckler e Guardiano (CA)', () => {
    const buckler = getShields().find(s => s.name === 'Buckler')!.id;
    const swash = getClassIdByName('Swashbuckler')!;
    const guardian = getClassIdByName('Guardian')!;
    const noPenalties = {} as never;
    const bucklerHero = (level: number, feats: CharacterFeat[], freeArchetype = false): Character => recalculateCharacter({
        ...mk(level, feats, freeArchetype), classId: swash, equippedShield: buckler,
        shieldState: { raised: true, currentHp: 6 },
    } as Character);

    it.each(['elegant-buckler', 'C5tSxOwDILefw4zq'])('Elegant Buckler (%s): sopra il livello niente +1, a livello pari +1; slot archetipo con Archetipo Gratuito spento niente +1', featId => {
        const base = getAC(bucklerHero(1, []), noPenalties);
        const future = bucklerHero(1, [entry(featId, 2)]);
        expect(getAC(future, noPenalties)).toBe(base);
        expect(future.feats).toHaveLength(1);
        expect(getAC(bucklerHero(2, [entry(featId, 2)]), noPenalties)).toBe(getAC(bucklerHero(2, []), noPenalties) + 1);
        expect(getAC(bucklerHero(2, [entry(featId, 2, 'archetype')], false), noPenalties)).toBe(getAC(bucklerHero(2, []), noPenalties));
        expect(getAC(bucklerHero(2, [entry(featId, 2, 'archetype')], true), noPenalties)).toBe(getAC(bucklerHero(2, []), noPenalties) + 1);
    });

    const guardianHero = (level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
        recalculateCharacter({ ...mk(level, feats), classId: guardian, ...extra } as Character);

    it('Sure-Footed: a CA, la voce sopra il livello non toglie la penalita clumsy; a livello pari si', () => {
        const medium = getArmor().filter(a => a.category === 'medium' && !a.name.includes('(')).sort((a, b) => (a.level ?? 0) - (b.level ?? 0))[0].id;
        const penalties = calculateConditionPenalties([{ id: 'clumsy', value: 2 }]);
        const none = getAC(guardianHero(10, [], { equippedArmor: medium }), penalties);
        expect(getAC(guardianHero(10, [entry('sure-footed', 12)], { equippedArmor: medium }), penalties)).toBe(none);
        expect(getAC(guardianHero(12, [entry('sure-footed', 12)], { equippedArmor: medium }), penalties)).toBe(getAC(guardianHero(12, [], { equippedArmor: medium }), penalties) + 2);
    });

    it('Raise Haft: con il segno attivo la CA sale solo se la voce e\' effettiva (non sopra il livello)', () => {
        const penalties = calculateConditionPenalties([]);
        const on = (c: Character): Character => recalculateCharacter(setSituationToggle(c, 'raise-haft', true));
        const weapon = getWeapons().find(w => w.name === 'Bo Staff')!;
        const gear = { equipment: [{ id: weapon.id, name: weapon.name, bulk: 1, wielded: { hands: 2 as const } }] };
        const futureOff = guardianHero(2, [entry('raise-haft', 4)], gear);
        expect(getAC(on(futureOff), penalties)).toBe(getAC(futureOff, penalties));
        const atOff = guardianHero(4, [entry('raise-haft', 4)], gear);
        expect(getAC(on(atOff), penalties)).toBe(getAC(atOff, penalties) + 2);
    });

    it('Mighty Bulwark (pf2e-math): sopra il livello la Destrezza conta ancora nei Riflessi; a livello pari no', () => {
        const bulwark = getArmor().find(a => (a.traits || []).some(t => t.toLowerCase() === 'bulwark') && a.category !== 'light')!;
        const dex18 = (c: Character): Character => ({ ...c, buffs: [], abilityScores: { ...c.abilityScores, dex: 18 } });
        const base = (level: number, feats: CharacterFeat[]): Character => dex18(guardianHero(level, feats, { equippedArmor: bulwark.id }));
        const without = calculateSavingThrow(base(8, []), 'reflex');
        expect(calculateSavingThrow(base(8, [entry('mighty-bulwark', 10)]), 'reflex')).toBe(without);
        expect(calculateSavingThrow(base(10, [entry('mighty-bulwark', 10)]), 'reflex')).toBe(calculateSavingThrow(base(10, []), 'reflex') - 4);
    });
});
