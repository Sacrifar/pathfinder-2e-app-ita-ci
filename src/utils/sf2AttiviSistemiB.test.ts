/**
 * Lotto 4b (sistemi per classe): i lettori «possiede / applica» di ira, Dragon Disciple, Beast Lord, formule di Alchemical
 * Crafting, Esemplare e requisiti del pacchetto custom ignorano i talenti in slot 'archetype' quando Archetipo Gratuito e' spento
 * (la voce resta in character.feats: invariante builder), e li vedono quando e' acceso.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getRageStrikeDamage, hasElementalEvolution, hasGuardsFury } from './barbarianRage';
import { hasDragonDiscipleDedication, hasClawsOfTheDragon, getDragonDiscipleType, getDragonDiscipleFeats } from './dragonDisciple';
import { hasBeastLordDedication, hasPackOfTheBeastLord, getBeastLordCompanions } from './beastLord';
import {
    getAlchemicalCraftingFeatIndex, getAlchemicalCraftingFormulaRules, getAlchemicalCraftingFormulaChoices,
} from './alchemicalCraftingFormulas';
import { getSanctifiedSoulTrait, getOwnedImbueFeats, getEnergizedSparkTraits, setImbue, setIkonWeaponItem } from './exemplarSpark';
import { getWeapons } from '../data/pf2e-loader';
import { IKON, ensureExemplarLeapFeats, getExemplarStrikeEffects } from './exemplarImmanence';
import { getUnmetCustomRequirements } from './customPack';
import { getActiveFeats } from './featSlotUsage';

const hero = (className: string, feats: CharacterFeat[], freeArchetype: boolean, level = 10): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName(className)!, level,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
const arch = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 2, source: 'class', slotType: 'archetype', ...extra });
const granted = (featId: string, grantedBy: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 2, source: 'bonus', slotType: 'archetype', grantedBy, ...extra });

describe('ira (Barbarian Dedication in slot archetipo)', () => {
    const ragingThrown = { isRanged: true, isThrown: true, isAgile: false };
    const raging = (freeArchetype: boolean): Character => ({
        ...hero('Barbarian', [arch('barbarian-dedication'), granted('raging-thrower', 'barbarian-dedication')], freeArchetype),
        activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
    } as Character);

    it('Raging Thrower figlio della Dedizione: FA spento = niente danno da ira ai tiri, acceso = presente', () => {
        expect(getRageStrikeDamage(raging(false), ragingThrown)).toBe(0);
        expect(getRageStrikeDamage(raging(true), ragingThrown)).toBe(2);
        expect(raging(false).feats).toHaveLength(2); // la voce non viene cancellata
    });
    it('Raging Thrower a mano in slot archetipo (senza concedente): idem', () => {
        const mk = (fa: boolean): Character => ({ ...hero('Barbarian', [arch('raging-thrower')], fa), activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } as Character);
        expect(getRageStrikeDamage(mk(false), ragingThrown)).toBe(0);
        expect(getRageStrikeDamage(mk(true), ragingThrown)).toBe(2);
    });
    it('Elemental Evolution e Guard\'s Fury in slot archetipo: rilevati solo con FA acceso', () => {
        expect(hasElementalEvolution(hero('Barbarian', [arch('elemental-evolution')], false))).toBe(false);
        expect(hasElementalEvolution(hero('Barbarian', [arch('elemental-evolution')], true))).toBe(true);
        expect(hasGuardsFury(hero('Barbarian', [arch('guards-fury')], false))).toBe(false);
        expect(hasGuardsFury(hero('Barbarian', [arch('guards-fury')], true))).toBe(true);
    });
    it('slot di classe: sempre attivo, qualunque sia la variante', () => {
        const inClass = hero('Barbarian', [{ featId: 'elemental-evolution', level: 2, source: 'class', slotType: 'class' }], false);
        expect(hasElementalEvolution(inClass)).toBe(true);
    });
});

describe('Alchemist Dedication / Herbalist: formule di Alchemical Crafting', () => {
    const feats = [arch('herbalist-dedication'), granted('alchemical-crafting', 'herbalist-dedication', { choiceMap: { alchemicalCraftingFormula1: 'x' } })];
    it('FA spento: nessuna regola dalla Dedizione, nessuna voce di Alchemical Crafting attiva', () => {
        const c = hero('Fighter', feats, false);
        expect(getAlchemicalCraftingFormulaRules(c)).toEqual(['standard']);
        expect(getAlchemicalCraftingFeatIndex(c)).toBe(-1);
        expect(getAlchemicalCraftingFormulaChoices(c)).toEqual(['', '', '', '']);
        expect(c.feats).toHaveLength(2);
    });
    it('FA acceso: regola Herbalist, voce trovata (indice nella lista completa) e scelta letta', () => {
        const c = hero('Fighter', feats, true);
        expect(getAlchemicalCraftingFormulaRules(c)).toContain('herbalist');
        expect(getAlchemicalCraftingFeatIndex(c)).toBe(1);
        expect(getAlchemicalCraftingFormulaChoices(c)[0]).toBe('x');
    });
    it('Alchemist Dedication in slot archetipo: Alchemical Crafting figlio segue il concedente', () => {
        const mk = (fa: boolean) => hero('Fighter', [arch('alchemist-dedication'), granted('alchemical-crafting', 'alchemist-dedication')], fa);
        expect(getAlchemicalCraftingFeatIndex(mk(false))).toBe(-1);
        expect(getAlchemicalCraftingFeatIndex(mk(true))).toBe(1);
    });
});

describe('Dragon Disciple (Dedizione in slot archetipo)', () => {
    const feats = [
        arch('dragon-disciple-dedication', { choiceMap: { dragonType: 'red' } }),
        granted('claws-of-the-dragon', 'dragon-disciple-dedication'),
    ];
    it('FA spento: ne\' Dedizione ne\' artigli ne\' tipo di drago; acceso: tutti presenti', () => {
        const off = hero('Fighter', feats, false);
        expect(hasDragonDiscipleDedication(off)).toBe(false);
        expect(hasClawsOfTheDragon(off)).toBe(false);
        expect(getDragonDiscipleType(off)).toBeUndefined();
        expect(getDragonDiscipleFeats(off)).toEqual([]);
        expect(off.feats).toHaveLength(2);
        const on = hero('Fighter', feats, true);
        expect(hasDragonDiscipleDedication(on)).toBe(true);
        expect(hasClawsOfTheDragon(on)).toBe(true);
        expect(getDragonDiscipleType(on)).toBe('red');
        expect(getDragonDiscipleFeats(on)).toHaveLength(2);
    });
});

describe('Beast Lord (Dedizione in slot archetipo)', () => {
    const feats = [
        arch('beast-lord-dedication', { choiceMap: { unitedCompanion: 'Lupo' } }),
        granted('pack-of-the-beast-lord', 'beast-lord-dedication', { choices: ['additionalCompanion:Orso'] }),
    ];
    it('FA spento: niente Dedizione, branco o compagni; acceso: presenti', () => {
        const off = hero('Ranger', feats, false);
        expect(hasBeastLordDedication(off)).toBe(false);
        expect(hasPackOfTheBeastLord(off)).toBe(false);
        expect(getBeastLordCompanions(off)).toEqual([]);
        const on = hero('Ranger', feats, true);
        expect(hasBeastLordDedication(on)).toBe(true);
        expect(hasPackOfTheBeastLord(on)).toBe(true);
        expect(getBeastLordCompanions(on).map(c => c.name)).toEqual(['Lupo', 'Orso']);
    });
});

describe('Esemplare: talenti scintilla/immanenza in slot archetipo', () => {
    it('Sanctified Soul ed Energized Spark: FA spento = assenti, acceso = presenti', () => {
        const mk = (fa: boolean) => hero('Exemplar', [
            arch('sanctified-soul', { level: 6, choices: ['holy'] }),
            arch('energized-spark', { level: 4, choices: ['fire'] }),
        ], fa, 8);
        expect(getSanctifiedSoulTrait(mk(false))).toBeUndefined();
        expect(getSanctifiedSoulTrait(mk(true))).toBe('holy');
        expect(getEnergizedSparkTraits(mk(false))).toEqual([]);
        expect(getEnergizedSparkTraits(mk(true))).toEqual(['fire']);
    });

    // Talenti di impressione veri (tabella IMBUE_FEATS): leap-the-falls (corpo), mated-birds-in-paired-flight (arma)
    const exemplar = (feats: CharacterFeat[], fa: boolean, level = 10): Character => ({
        ...hero('Exemplar', feats, fa, level),
        exemplarIkons: { selectedIkons: [IKON.scar, IKON.sandals, IKON.blade], activeIkon: IKON.scar },
    });
    const dagger = { id: 'dagger', instanceId: 'dagger', name: 'Dagger', traits: ['thrown-10'], range: 10, damageDice: 1, damage: '1d4' };

    it('getOwnedImbueFeats: Leap the Falls in slot archetipo = escluso con FA spento, incluso con FA acceso', () => {
        const feats = [arch('leap-the-falls')];
        expect(getOwnedImbueFeats(exemplar(feats, false)).map(d => d.slug)).toEqual([]);
        expect(getOwnedImbueFeats(exemplar(feats, true)).map(d => d.slug)).toEqual(['leap-the-falls']);
        // slot di classe: sempre posseduto
        expect(getOwnedImbueFeats(exemplar([{ ...arch('leap-the-falls'), slotType: 'class' }], false)).map(d => d.slug)).toEqual(['leap-the-falls']);
        expect(exemplar(feats, false).feats).toHaveLength(1);
    });

    it('ensureExemplarLeapFeats: Powerful Leap e Quick Jump solo con FA acceso (Leap the Falls in slot archetipo)', () => {
        const mk = (fa: boolean) => setImbue(exemplar([arch('leap-the-falls')], fa), 'leap-the-falls', IKON.scar);
        const off = ensureExemplarLeapFeats(mk(false));
        expect(off.feats.some(f => f.featId === 'powerful-leap' || f.featId === 'quick-jump')).toBe(false);
        const on = ensureExemplarLeapFeats(mk(true));
        expect(on.feats.map(f => f.featId)).toEqual(expect.arrayContaining(['powerful-leap', 'quick-jump']));
        // con FA spento una concessione gia' presente (preso con FA acceso) viene tolta, non lasciata
        const turnedOff = ensureExemplarLeapFeats({ ...on, variantRules: { ...on.variantRules, freeArchetype: false } });
        expect(turnedOff.feats.some(f => f.featId === 'powerful-leap')).toBe(false);
    });

    it('ensureExemplarLeapFeats: la voce in slot archetipo inattivo non fissa il livello della concessione (conta quella attiva)', () => {
        // due copie di Leap the Falls: la prima (livello 8) in slot archetipo = inattiva con FA spento, la seconda (livello 2) in slot di classe
        const feats = [arch('leap-the-falls', { level: 8 }), { ...arch('leap-the-falls', { level: 2 }), slotType: 'class' as const }];
        const c = ensureExemplarLeapFeats(setImbue(exemplar(feats, false, 5), 'leap-the-falls', IKON.scar));
        expect(c.feats.filter(f => f.featId === 'powerful-leap' || f.featId === 'quick-jump').map(f => f.level)).toEqual([2, 2]);
    });

    it('ownedImbue (dadi con interruttore): Mated Birds in slot archetipo non aggiunge il dado con FA spento', () => {
        const mk = (fa: boolean): Character => {
            const c = setIkonWeaponItem(setImbue(exemplar([arch('mated-birds-in-paired-flight', { level: 10 })], fa), 'mated-birds-in-paired-flight', IKON.blade), IKON.blade, 'dagger');
            return { ...c, activeToggles: ['rejoin-in-flight'], equipment: [{ id: getWeapons().find(w => w.name === 'Dagger')!.id, instanceId: 'dagger', name: 'Dagger', bulk: 0.1, quantity: 1 }] };
        };
        expect(getExemplarStrikeEffects(mk(false), dagger).dice).toEqual([]);
        expect(getExemplarStrikeEffects(mk(true), dagger).dice).toEqual([{ name: 'Mated Birds in Paired Flight', dice: '1d4', damageType: undefined, weaponDie: true }]);
    });
});

describe('Pacchetto custom: requisiti di talento', () => {
    it('un talento richiesto presente solo in slot archetipo con FA spento risulta mancante', () => {
        const req = [{ type: 'feat' as const, featName: 'Toughness' }];
        expect(getUnmetCustomRequirements(hero('Fighter', [arch('toughness')], false), req)).toHaveLength(1);
        expect(getUnmetCustomRequirements(hero('Fighter', [arch('toughness')], true), req)).toHaveLength(0);
        expect(getUnmetCustomRequirements(hero('Fighter', [{ featId: 'toughness', level: 1, source: 'class', slotType: 'class' }], false), req)).toHaveLength(0);
    });
});

describe('coerenza con getActiveFeats', () => {
    it('la lista completa resta intatta, l\'helper filtra', () => {
        const c = hero('Fighter', [arch('beast-lord-dedication')], false);
        expect(c.feats).toHaveLength(1);
        expect(getActiveFeats(c)).toHaveLength(0);
    });
});
