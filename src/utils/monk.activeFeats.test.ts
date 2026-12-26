/**
 * Talenti attivi / effettivi nei lettori del Monaco (lotto 4c, sf2-4c-monk).
 *
 * - Un talento in slot 'archetype' con Archetipo Gratuito spento e' INATTIVO: nessun effetto (resta in character.feats).
 * - I lettori `has…` di monkKiPool / monkStances / monkWeapons passano da getEffectiveFeats: una voce con livello sopra
 *   quello del PG non ha effetto (e lo riprende a livello pari).
 * - monkFlurry / monkStrikeAlterations / qiSpellDamageTypes / fistStrike usano getActiveFeats e tengono il proprio controllo di livello.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import * as kiPool from './monkKiPool';
import * as stances from './monkStances';
import * as weapons from './monkWeapons';
import { hasStunningBlows } from './monkFlurry';
import { getEntwinedEnergyType, getQiSpellDamageTypes } from './qiSpellDamageTypes';
import { applyMonkStrikeAlterations } from './monkStrikeAlterations';
import { getFistWeapon, hasArcaneFistsFeat, hasPowerfulFist } from './fistStrike';

/** Voce di talento per slug o _id (come nei salvataggi), con slot e livello a scelta. */
const entry = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 1, source: 'class', slotType: 'class', ...extra } as CharacterFeat);
/** Voce di un talento reale, trovato per nome. */
const named = (name: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`talento ${name} non trovato`);
    return entry(f.rawId || f.id, extra);
};
const build = (feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level: 12, feats, ...extra } as Character);
const archetype = { slotType: 'archetype' } as const;

// Rilevatori `has…` (character) -> slug del talento, uno per funzione toccata.
const KI_POOL: Array<[string, (c: Character) => boolean, string]> = [
    ['hasElementalFist', kiPool.hasElementalFist, 'elemental-fist'],
    ['hasKiCuttingSight', kiPool.hasKiCuttingSight, 'ki-cutting-sight'],
    ['hasInnerFireMonk', kiPool.hasInnerFireMonk, 'inner-fire-monk'],
    ['hasDiamondSoul', kiPool.hasDiamondSoul, 'diamond-soul'],
    ['hasTongueOfSunAndMoon', kiPool.hasTongueOfSunAndMoon, 'tongue-of-sun-and-moon'],
    ['hasLightningKi', kiPool.hasLightningKi, 'lightning-qi'],
    ['hasQiSpells', kiPool.hasQiSpells, 'qi-spells'],
    ['hasAdvancedQiSpells', kiPool.hasAdvancedQiSpells, 'advanced-qi-spells'],
    ['hasMasterQiSpells', kiPool.hasMasterQiSpells, 'master-qi-spells'],
    ['hasGrandmasterQiSpells', kiPool.hasGrandmasterQiSpells, 'grandmaster-qi-spells'],
    ['hasClingingShadowsInitiate', kiPool.hasClingingShadowsInitiate, 'clinging-shadows-initiate'],
    ['hasEntwinedEnergyKi', kiPool.hasEntwinedEnergyKi, 'entwined-energy-ki'],
    ['hasCobraEnvenom', kiPool.hasCobraEnvenom, 'cobra-envenom'],
    ['hasDisruptQi', kiPool.hasDisruptQi, 'disrupt-qi'],
    ['hasSenseKi', kiPool.hasSenseKi, 'sense-ki'],
    ['hasQiCenter', kiPool.hasQiCenter, 'qi-center'],
];
const STANCES: Array<[string, (c: Character) => boolean, string]> = [
    ['hasStumblingStance', stances.hasStumblingStance, 'stumbling-stance'],
    ['hasCraneFlutter', stances.hasCraneFlutter, 'crane-flutter'],
    ['hasWaterStep', stances.hasWaterStep, 'water-step'],
    ['hasFuseStance', stances.hasFuseStance, 'fuse-stance'],
    ['hasMountainStronghold', stances.hasMountainStronghold, 'mountain-stronghold'],
    ['hasTangledForestStance', stances.hasTangledForestStance, 'tangled-forest-stance'],
    ['hasWakeToStrife', stances.hasWakeToStrife, 'wake-to-strife'],
    ['hasWhirlingInTheSummerStorm', stances.hasWhirlingInTheSummerStorm, 'whirling-in-the-summer-storm'],
    ['hasWindingFlow', stances.hasWindingFlow, 'winding-flow'],
    ['hasPeafowlStrut', stances.hasPeafowlStrut, 'peafowl-strut'],
    ['hasWaveSpiral', stances.hasWaveSpiral, 'wave-spiral'],
    ['hasWhirlingBladeStance', stances.hasWhirlingBladeStance, 'whirling-blade-stance'],
];
const WEAPONS: Array<[string, (c: Character) => boolean, string]> = [
    ['hasMonasticWeaponry', weapons.hasMonasticWeaponry, 'monastic-weaponry'],
    ['hasAdvancedMonasticWeaponry', weapons.hasAdvancedMonasticWeaponry, 'advanced-monastic-weaponry'],
    ['hasAncestralWeaponry', weapons.hasAncestralWeaponry, 'ancestral-weaponry'],
    ['hasShatteringStrikeMonk', weapons.hasShatteringStrikeMonk, 'shattering-strike-monk'],
    ['hasFlingingBlow', weapons.hasFlingingBlow, 'flinging-blow'],
    ['hasImprovedKnockback', weapons.hasImprovedKnockback, 'improved-knockback'],
    ['hasProjectileSnatching', weapons.hasProjectileSnatching, 'projectile-snatching'],
    ['hasPinningFire', weapons.hasPinningFire, 'pinning-fire'],
    ['hasFocusedShot', weapons.hasFocusedShot, 'focused-shot'],
];

describe.each([
    ['monkKiPool', KI_POOL],
    ['monkStances', STANCES],
    ['monkWeapons', WEAPONS],
] as const)('%s: rilevatori su getEffectiveFeats', (_file, detectors) => {
    it.each(detectors)('%s: slot archetipo con Archetipo Gratuito spento -> falso; acceso -> vero; la voce resta', (_n, has, slug) => {
        const feats = [entry(slug, archetype)];
        const off = build(feats);
        expect(has(off)).toBe(false);
        expect(off.feats).toHaveLength(1);
        expect(has(build(feats, { variantRules: { freeArchetype: true } } as Partial<Character>))).toBe(true);
        // lo stesso talento in uno slot di classe (non archetipo) vale sempre
        expect(has(build([entry(slug)]))).toBe(true);
    });

    it.each(detectors)('%s: voce sopra il livello del PG -> nessun effetto; a livello pari -> effetto', (_n, has, slug) => {
        const feats = [entry(slug, { level: 8 })];
        expect(has(build(feats, { level: 6 }))).toBe(false);
        expect(has(build(feats, { level: 7 }))).toBe(false);
        expect(has(build(feats, { level: 8 }))).toBe(true);
        expect(has(build(feats, { level: 9 }))).toBe(true);
        expect(build(feats, { level: 6 }).feats).toHaveLength(1);
    });
});

describe('getQiSpellSlots (monkKiPool)', () => {
    it('Qi Spells in slot archetipo con Archetipo Gratuito spento non da slot', () => {
        expect(kiPool.getQiSpellSlots(build([entry('qi-spells', archetype)]))).toEqual([]);
        expect(kiPool.getQiSpellSlots(build([entry('qi-spells', archetype)], { variantRules: { freeArchetype: true } } as Partial<Character>)))
            .toEqual([{ level: 1, count: 1 }]);
    });
});

describe('monkFlurry: Stunning Blows (getActiveFeats + livello della voce)', () => {
    it('slot archetipo con Archetipo Gratuito spento -> falso; acceso -> vero', () => {
        const feats = [named('Stunning Blows', archetype)];
        expect(hasStunningBlows(build(feats))).toBe(false);
        expect(build(feats).feats).toHaveLength(1);
        expect(hasStunningBlows(build(feats, { variantRules: { freeArchetype: true } } as Partial<Character>))).toBe(true);
    });
    it('il controllo di livello gia\' presente resta: voce sopra il livello -> falso, a livello pari -> vero', () => {
        const feats = [named('Stunning Blows', { level: 8 })];
        expect(hasStunningBlows(build(feats, { level: 7 }))).toBe(false);
        expect(hasStunningBlows(build(feats, { level: 8 }))).toBe(true);
    });
});

describe('qiSpellDamageTypes: monkFeat (Entwined Energy Ki, Elemental Fist)', () => {
    it('Entwined Energy Ki in slot archetipo con Archetipo Gratuito spento non aggiunge il tipo', () => {
        const feats = [named('Entwined Energy Ki', { ...archetype, choiceMap: { entwinedEnergyKi: 'fire' } })];
        expect(getEntwinedEnergyType(build(feats))).toBeUndefined();
        expect(getQiSpellDamageTypes(build(feats), 'Qi Blast')).toEqual(['force']);
        const on = build(feats, { variantRules: { freeArchetype: true } } as Partial<Character>);
        expect(getEntwinedEnergyType(on)).toBe('fire');
        expect(getQiSpellDamageTypes(on, 'Qi Blast')).toEqual(['force', 'fire']);
    });
    it('Elemental Fist in slot archetipo con Archetipo Gratuito spento non aggiunge i tipi elementali a Inner Upheaval', () => {
        const feats = [named('Elemental Fist', archetype)];
        expect(getQiSpellDamageTypes(build(feats), 'Inner Upheaval')).toEqual(['force', 'spirit', 'vitality', 'void']);
        expect(getQiSpellDamageTypes(build(feats, { variantRules: { freeArchetype: true } } as Partial<Character>), 'Inner Upheaval'))
            .toContain('electricity');
    });
    it('il controllo di livello gia\' presente resta: Elemental Fist sopra il livello del PG -> nessun tipo elementale', () => {
        const feats = [named('Elemental Fist', { level: 8 })];
        expect(getQiSpellDamageTypes(build(feats, { level: 7 }), 'Inner Upheaval')).toHaveLength(4);
        expect(getQiSpellDamageTypes(build(feats, { level: 8 }), 'Inner Upheaval')).toContain('electricity');
    });
});

describe('monkStrikeAlterations: hasFeatNamed (Effortless Reach)', () => {
    const monk = (feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
        ({ classId: getClassIdByName('Monk'), level: 20, feats, activeToggles: [], ...extra } as unknown as Character);
    it('slot archetipo con Archetipo Gratuito spento -> il pugno non ha reach; acceso -> reach', () => {
        const feats = [named('Effortless Reach', archetype)];
        const off = monk(feats);
        expect(applyMonkStrikeAlterations(getFistWeapon(off), off).traits).not.toContain('reach');
        expect(off.feats).toHaveLength(1);
        const on = monk(feats, { variantRules: { freeArchetype: true } } as Partial<Character>);
        expect(applyMonkStrikeAlterations(getFistWeapon(on), on).traits).toContain('reach');
    });
    it('il controllo di livello gia\' presente resta: voce sopra il livello -> nessuna reach, a livello pari -> reach', () => {
        const feats = [named('Effortless Reach', { level: 12 })];
        const low = monk(feats, { level: 11 });
        expect(applyMonkStrikeAlterations(getFistWeapon(low), low).traits).not.toContain('reach');
        const eq = monk(feats, { level: 12 });
        expect(applyMonkStrikeAlterations(getFistWeapon(eq), eq).traits).toContain('reach');
    });
});

describe('fistStrike: fonti del pugno e Arcane Fists (getActiveFeats + livello della voce)', () => {
    const fighter = getClassIdByName('Fighter')!;
    it('Monk Dedication in slot archetipo con Archetipo Gratuito spento non da Powerful Fist; acceso si', () => {
        const feats = [entry('monk-dedication', { ...archetype, level: 2 })];
        expect(hasPowerfulFist({ classId: fighter, level: 6, feats })).toBe(false);
        expect(getFistWeapon({ classId: fighter, level: 6, feats }).damage).toBe('1d4');
        expect(hasPowerfulFist({ classId: fighter, level: 6, feats, variantRules: { freeArchetype: true } } as Parameters<typeof hasPowerfulFist>[0])).toBe(true);
    });
    it('Arcane Fists in slot archetipo con Archetipo Gratuito spento -> falso; acceso -> vero', () => {
        const feats = [entry('arcane-fists', archetype)];
        expect(hasArcaneFistsFeat({ level: 6, feats })).toBe(false);
        expect(getFistWeapon({ classId: fighter, level: 6, feats }).traits).not.toContain('arcane');
        expect(hasArcaneFistsFeat({ level: 6, feats, variantRules: { freeArchetype: true } } as Parameters<typeof hasArcaneFistsFeat>[0])).toBe(true);
    });
    it('il controllo di livello gia\' presente resta: Arcane Fists sopra il livello -> falso, a livello pari -> vero', () => {
        const feats = [entry('arcane-fists', { level: 4 })];
        expect(hasArcaneFistsFeat({ level: 3, feats })).toBe(false);
        expect(hasArcaneFistsFeat({ level: 4, feats })).toBe(true);
    });
});
