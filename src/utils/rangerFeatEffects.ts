/**
 * Ranger feats whose effects the sheet computes from state it keeps:
 *   - Animal Strength: Animal Feature (claws / jaws) as togglable unarmed Strikes + bleed on a critical hit
 *   - Powerful Snares: snare DC = max(snare DC, class DC)
 *   - Master Monster Hunter: Nature to Recall Knowledge about any creature (optional modifier) and the Monster
 *     Hunter benefit on a success (label of the Monster Hunter modifier, rangerWeaponEffects.ts)
 *   - Manifold Edge: a different hunter's edge for the current Hunt Prey (stored choice, classFeatureChoices.ts)
 *   - Masterful Companion: Masterful Hunter benefit of the edge, computed on the animal companion's statistics
 *
 * The sheet has no target model: the prey, its creature type and the Animal Feature spell are confirmed by the
 * player with toggles / ticks.
 */

import type { Character, EquippedItem, WeaponRunes } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getWeapons } from '../data/pf2e-loader';
import { itemKey } from './equipmentInstance';
import { HANDWRAPS_ID } from './fistStrike';
import type { OptionalRollModifier } from './situationalEffects';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { getHuntersEdgeType, type HuntersEdgeType } from './rangerHuntersEdge';
import { resolveCompanion } from './animalCompanion';
import { getProgressionValue } from '../data/classAbilityProgressions';

// minLevel = level at which the feat's effect exists; the entry itself must also be effective (active + taken at a level <= the character's)
const hasAtLevel = (c: Character, slug: string, minLevel: number): boolean =>
    (c.level || 1) >= minLevel && characterHasEffectiveFeatId(c, slug);

// ---------------------------------------------------------------------------
// Animal Strength + Animal Feature (spell)
// ---------------------------------------------------------------------------

export const hasAnimalStrengthActive = (c: Character): boolean => hasAtLevel(c, 'animal-strength', 6);

export type AnimalFeatureKind = 'claws' | 'jaws';
export const ANIMAL_FEATURE_TOGGLES: Record<AnimalFeatureKind, string> = {
    claws: 'self:effect:animal-feature-claws',
    jaws: 'self:effect:animal-feature-jaws',
};

const ANIMAL_FEATURE_STRIKES: Record<AnimalFeatureKind, Pick<LoadedWeapon, 'id' | 'name' | 'nameIt' | 'damage' | 'damageType' | 'traits'>> = {
    claws: { id: 'animal-feature-claw', name: 'Claw (Animal Feature)', nameIt: 'Artiglio (Aspetto Animalesco)', damage: '1d6', damageType: 'slashing', traits: ['agile', 'finesse', 'unarmed'] },
    jaws: { id: 'animal-feature-jaws', name: 'Jaws (Animal Feature)', nameIt: 'Mascelle (Aspetto Animalesco)', damage: '1d8', damageType: 'piercing', traits: ['unarmed'] },
};

export function isAnimalFeatureOn(character: Character, kind: AnimalFeatureKind): boolean {
    return (character.activeToggles || []).includes(ANIMAL_FEATURE_TOGGLES[kind]);
}

/** Switch the claw / jaws of Animal Feature on or off (the spell is cast again each time: the player picks the feature). */
export function setAnimalFeature(character: Character, kind: AnimalFeatureKind, on: boolean): Character {
    const atom = ANIMAL_FEATURE_TOGGLES[kind];
    const rest = (character.activeToggles || []).filter(t => t !== atom);
    return { ...character, activeToggles: on ? [...rest, atom] : rest };
}

/** Unarmed Strikes of the Animal Feature options that are on (claws: 1d6 slashing agile finesse; jaws: 1d8 piercing). */
export function getAnimalFeatureStrikes(character: Character): LoadedWeapon[] {
    const out: LoadedWeapon[] = [];
    for (const kind of ['claws', 'jaws'] as AnimalFeatureKind[]) {
        if (!isAnimalFeatureOn(character, kind)) continue;
        const s = ANIMAL_FEATURE_STRIKES[kind];
        out.push({
            ...s, category: 'unarmed', group: 'brawling', rarity: 'common', hands: 0, bulk: 0, priceGp: 0,
            range: null, reload: '', level: 0, description: '',
        });
    }
    return out;
}

const ANIMAL_FEATURE_NAMES = new Set(Object.values(ANIMAL_FEATURE_STRIKES).map(s => s.name));

export const isAnimalFeatureStrike = (weapon: { id?: string }): boolean =>
    !!weapon.id && Object.values(ANIMAL_FEATURE_STRIKES).some(s => s.id === weapon.id);

/** Weapons in the inventory that carry runes: the ones whose runes Animal Strength can borrow. */
export function getAnimalStrengthRuneSources(character: Character): Array<{ key: string; item: EquippedItem; runes: WeaponRunes }> {
    const weaponIds = new Set(getWeapons().map(w => w.id));
    const out: Array<{ key: string; item: EquippedItem; runes: WeaponRunes }> = [];
    for (const e of character.equipment || []) {
        const runes = e.runes as WeaponRunes | undefined;
        if (e.id === HANDWRAPS_ID || !weaponIds.has(e.id) || !runes || (!runes.potencyRune && !runes.strikingRune && !(runes.propertyRunes?.length))) continue;
        out.push({ key: itemKey(e), item: e, runes });
    }
    return out;
}

/** Pick the carried weapon whose runes the claws / jaws use (or undefined for none). */
export function setAnimalStrengthWeapon(character: Character, key: string | undefined): Character {
    const { rangerAnimalStrengthWeapon: _old, ...rest } = character;
    return (key ? { ...rest, rangerAnimalStrengthWeapon: key } : rest) as Character;
}

/**
 * Animal Strength: all runes of a carried weapon apply to the claw / jaws and replace any other source (handwraps).
 * Undefined when no weapon is chosen (or it no longer has runes), so the usual unarmed runes stay.
 */
export function getAnimalStrengthRunes(character: Character): WeaponRunes | undefined {
    if (!hasAnimalStrengthActive(character) || !character.rangerAnimalStrengthWeapon) return undefined;
    return getAnimalStrengthRuneSources(character).find(s => s.key === character.rangerAnimalStrengthWeapon)?.runes;
}

/**
 * Animal Strength: a critical hit with the claw / jaws of Animal Feature deals 1d6 persistent bleed.
 * A roll of its own (the Strike's «Persistent damage» button), never dice of the damage roll; a benefit of the critical hit, so not doubled.
 */
export function getAnimalStrengthModifiers(character: Character, weaponName: string): OptionalRollModifier[] {
    if (!hasAnimalStrengthActive(character) || !ANIMAL_FEATURE_NAMES.has(weaponName)) return [];
    return [{
        id: 'ranger:animal-strength:bleed', name: 'Animal Strength (1d6 persistent bleed)', bonus: 0, bonusType: 'untyped',
        // No amount in the sources: the persistent button already prints it, with the type
        selectors: ['damage'], conditions: [], source: 'Animal Strength', sourceIt: 'Forza Animale',
        persistentRoll: { base: '1d6', multiplies: false, damageType: 'bleed', criticalOnly: true, nonCriticalOnly: false },
    }];
}

// ---------------------------------------------------------------------------
// Powerful Snares
// ---------------------------------------------------------------------------

export const hasPowerfulSnaresActive = (c: Character): boolean => hasAtLevel(c, 'powerful-snares', 8);

/** Ranger class DC (Strength or Dexterity key), undefined without class. Also as the Dual Class second class (classFeatureOf.ts). */
export function getRangerClassDC(character: Character): number | undefined {
    return calculateClassDCWithConditions(viewForClass(character, 'Ranger'), ['str', 'dex'])?.value;
}

/**
 * Saving throw DC of a snare you set: with Powerful Snares the higher of the snare's own DC and your class DC.
 * Without the feat the snare's own DC (undefined when it is not given).
 */
export function getSnareDC(character: Character, snareDC?: number): number | undefined {
    if (!hasPowerfulSnaresActive(character)) return snareDC;
    const classDC = getRangerClassDC(character);
    if (classDC === undefined) return snareDC;
    return snareDC === undefined ? classDC : Math.max(snareDC, classDC);
}

// ---------------------------------------------------------------------------
// Master Monster Hunter
// ---------------------------------------------------------------------------

export const hasMasterMonsterHunterActive = (c: Character): boolean => hasAtLevel(c, 'master-monster-hunter', 10);

/** Nature to Recall Knowledge about any creature: reminder tick on the Nature check (the creature type is the player's call). */
export function getMasterMonsterHunterModifiers(character: Character): OptionalRollModifier[] {
    if (!hasMasterMonsterHunterActive(character)) return [];
    return [{
        id: 'ranger:master-monster-hunter:recall-knowledge', name: 'Master Monster Hunter', bonus: 0, bonusType: 'untyped',
        selectors: ['skill-nature'], conditions: ['master-monster-hunter-recall'], source: 'Master Monster Hunter',
        sourceIt: 'Cacciatore di Mostri Magistrale',
    }];
}

// ---------------------------------------------------------------------------
// Manifold Edge
// ---------------------------------------------------------------------------

export type AlternateEdge = Exclude<HuntersEdgeType, 'vindication'>;
export const ALTERNATE_EDGES: AlternateEdge[] = ['flurry', 'outwit', 'precision'];

export const hasManifoldEdgeActive = (c: Character): boolean => hasAtLevel(c, 'manifold-edge', 18);

/** The edge chosen with Manifold Edge for the current Hunt Prey, if it differs from the level 1 edge. */
export function getManifoldEdge(character: Character): AlternateEdge | undefined {
    if (!hasManifoldEdgeActive(character)) return undefined;
    const chosen = character.rangerManifoldEdge;
    if (!chosen || !ALTERNATE_EDGES.includes(chosen) || chosen === getHuntersEdgeType(character)) return undefined;
    return chosen;
}

/** Pick the alternate edge (or undefined to go back to the level 1 edge). */
export function setManifoldEdge(character: Character, edge: AlternateEdge | undefined): Character {
    const { rangerManifoldEdge: _old, ...rest } = character;
    return (edge ? { ...rest, rangerManifoldEdge: edge } : rest) as Character;
}

/** The edge whose benefit applies now (Manifold Edge replaces the level 1 edge; Vindication has no alternate form). */
export function getEffectiveEdgeType(character: Character): HuntersEdgeType | null {
    return getManifoldEdge(character) ?? getHuntersEdgeType(character);
}

// ---------------------------------------------------------------------------
// Animal Companion: the companion gains Hunt Prey's benefits and the hunter's edge benefit (Player Core, Animal Companion)
// ---------------------------------------------------------------------------

export interface CompanionHuntPreyBenefit {
    /** The edge whose benefit the companion has now (Manifold Edge's choice, else the level 1 edge) */
    edge: HuntersEdgeType;
    /** Hunt Prey: circumstance bonus to Perception to Seek and Survival to Track the prey (+2; Masterful Hunter is the other block) */
    seekTrack: number;
    /** Flurry: multiple attack penalty against the prey on the 2nd attack and on the 3rd and later (agile: one less) */
    flurry?: { second: number; secondAgile: number; third: number; thirdAgile: number };
    /** Outwit: circumstance bonus to Deception, Intimidation, Stealth and Recall Knowledge about the prey, and to AC against its attacks */
    outwit?: { skillBonus: number; ac: number };
    /** Precision: dice of the first hit of the round against the prey (the ranger's level: 1d8, 2d8 from 11, 3d8 from 19) */
    precision?: { first: string };
}

/**
 * What the ranger's animal companion gets from Hunt Prey and the hunter's edge: numbers from the Player Core, no rolls (the companion has
 * no roll engine in the sheet: its statistics are shown). Vindication is for spell attack rolls, which the companion has not.
 * Undefined without the Animal Companion feat at the current level or a hunter's edge (the base benefit needs no statistics of the companion).
 * The Masterful Hunter version (Masterful Companion, level 18) is `getMasterfulCompanionBenefit`, from the companion's own proficiency ranks.
 */
export function getCompanionHuntPreyBenefit(character: Character): CompanionHuntPreyBenefit | undefined {
    if (!hasAtLevel(character, 'animal-companion-ranger', 1)) return undefined;
    const edge = getEffectiveEdgeType(character);
    if (!edge) return undefined;
    const level = character.level || 1;
    const benefit: CompanionHuntPreyBenefit = { edge, seekTrack: 2 };
    if (edge === 'flurry') benefit.flurry = { second: 3, secondAgile: 2, third: 6, thirdAgile: 4 };
    else if (edge === 'outwit') benefit.outwit = { skillBonus: 2, ac: 1 };
    else if (edge === 'precision') benefit.precision = { first: getProgressionValue<{ formula: string }>('hunt-prey-precision', level)?.formula ?? '1d8' };
    return benefit;
}

// ---------------------------------------------------------------------------
// Masterful Companion
// ---------------------------------------------------------------------------

export const hasMasterfulCompanionActive = (c: Character): boolean => hasAtLevel(c, 'masterful-companion', 18);

export interface MasterfulCompanionBenefit {
    edge: AlternateEdge;
    /** Flurry: needs master proficiency with the companion's weapon; its attacks are at most expert */
    flurry?: { eligible: boolean; attackRank: string; second: number; third: number; secondAgile: number; thirdAgile: number };
    /** Outwit: circumstance bonus per skill (+4 with master proficiency, else +2) and to AC (+2 with master defense, else +1) */
    outwit?: { skills: Array<{ id: string; bonus: number }>; ac: number };
    /** Precision: dice of the second and (level 19) third hit of the round against the prey */
    precision?: { second: string; third?: string };
}

const RANK_ORDER = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const isMaster = (rank?: string): boolean => RANK_ORDER.indexOf(rank ?? 'untrained') >= 3;

/**
 * Masterful Hunter benefit of the hunter's edge for the animal companion, from the companion's own proficiency ranks.
 * The companion uses the level 1 edge ("the benefit associated with your hunter's edge"). Undefined without the
 * feat, the companion, or with the Vindication edge (spell attacks only).
 */
export function getMasterfulCompanionBenefit(character: Character): MasterfulCompanionBenefit | undefined {
    if (!hasMasterfulCompanionActive(character)) return undefined;
    // Manifold Edge: «you don't gain the extra benefit from Masterful Hunter» for the edge chosen for this Hunt Prey: the companion gets none either
    if (getManifoldEdge(character)) return undefined;
    const edge = getHuntersEdgeType(character);
    if (!edge || edge === 'vindication') return undefined;
    const companion = resolveCompanion(character, 'ranger');
    if (!companion) return undefined;
    return masterfulBenefitFor(edge, companion.combat, character.level || 1);
}

/** The ranks of a companion that the Masterful Hunter benefit reads: its attacks, its unarmored defense and its skills */
export interface CompanionRanks {
    attackRank?: string;
    defenseRank?: string;
    skills?: ReadonlyArray<{ id: string; rank?: string }>;
}

/** The Masterful benefit of an edge from a companion's ranks (the animal companion class state and the Pets card share it) */
function masterfulBenefitFor(edge: HuntersEdgeType, combat: CompanionRanks, level: number): MasterfulCompanionBenefit | undefined {
    if (edge === 'vindication') return undefined;
    if (edge === 'flurry') {
        const attackRank = combat.attackRank ?? 'trained';
        return { edge, flurry: { eligible: isMaster(attackRank), attackRank, second: 2, third: 4, secondAgile: 1, thirdAgile: 2 } };
    }
    if (edge === 'outwit') {
        const rankOf = (id: string) => combat.skills?.find(s => s.id === id)?.rank;
        const skills = ['deception', 'intimidation', 'stealth'].map(id => ({ id, bonus: isMaster(rankOf(id)) ? 4 : 2 }));
        return { edge, outwit: { skills, ac: isMaster(combat.defenseRank) ? 2 : 1 } };
    }
    return { edge, precision: { second: level >= 19 ? '2d8' : '1d8', ...(level >= 19 ? { third: '1d8' } : {}) } };
}

// ---------------------------------------------------------------------------
// The Pets card of the animal companion (PetsPanel): what the companion has against the hunted prey
// ---------------------------------------------------------------------------

/**
 * Hunt Prey and the hunter's edge on the companion's card, against the prey only (never always on: the card shows them as a separate block
 * beside the statistics). With Masterful Companion the Masterful Hunter benefit replaces the base one (flurry, outwit) or adds the second and
 * third hits (precision), from the companion's own ranks. Undefined without the Animal Companion feat at the current level or a hunter's edge.
 */
export interface PetPreyView {
    edge: HuntersEdgeType;
    /** Hunt Prey: circumstance bonus to Perception to Seek and Survival to Track the prey */
    seekTrack: number;
    /** Masterful Companion applies (level 18 and the feat) */
    masterful: boolean;
    flurry?: { second: number; secondAgile: number; third: number; thirdAgile: number; masterful: boolean };
    outwit?: { skills: Array<{ id: string; bonus: number }>; ac: number; masterful: boolean };
    precision?: { first: string; second?: string; third?: string };
}

export function getPetPreyView(character: Character, ranks: CompanionRanks): PetPreyView | undefined {
    const base = getCompanionHuntPreyBenefit(character);
    if (!base) return undefined;
    // Not with Manifold Edge's chosen edge (same rule as getMasterfulCompanionBenefit: the RangerModal block and this card agree)
    const masterful = hasMasterfulCompanionActive(character) && !getManifoldEdge(character) ? masterfulBenefitFor(base.edge, ranks, character.level || 1) : undefined;
    const view: PetPreyView = { edge: base.edge, seekTrack: base.seekTrack, masterful: !!masterful };
    if (base.flurry) {
        const m = masterful?.flurry;
        view.flurry = m?.eligible ? { second: m.second, secondAgile: m.secondAgile, third: m.third, thirdAgile: m.thirdAgile, masterful: true } : { ...base.flurry, masterful: false };
    } else if (base.outwit) {
        const m = masterful?.outwit;
        view.outwit = m ? { skills: m.skills, ac: m.ac, masterful: true }
            : { skills: ['deception', 'intimidation', 'stealth'].map(id => ({ id, bonus: base.outwit!.skillBonus })), ac: base.outwit.ac, masterful: false };
    } else if (base.precision) {
        view.precision = { first: base.precision.first, ...(masterful?.precision ?? {}) };
    }
    return view;
}
