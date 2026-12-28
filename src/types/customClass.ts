/**
 * Custom Pack: homebrew class (Pathbuilder "Custom Pack > Classes").
 * Stored in the custom library (`pf2e-custom-pack`), id `custom:<slug>`. Converted to `LoadedClass` plus a
 * `ClassProgression` / spellcaster config by data/customClassLoaded.ts, so the recalculation from scratch
 * (HP, saves, proficiencies, key ability, class DC, spell slots, feat slots) reads it like a game class.
 */

import type { AbilityName, Proficiency } from './character';
import type { CustomEffect } from './customPack';

export interface CustomClassFeature {
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    /** Character level at which the feature is gained (1-20) */
    level: number;
    /** Effects start working at `level` (never earlier) */
    effects: CustomEffect[];
}

export interface CustomClassSpecialGrant {
    /** CustomSpecial id */
    specialId: string;
    level: number;
}

export interface CustomClassDCStep {
    level: number;
    rank: Proficiency;
}

export interface CustomClassSpellcasting {
    tradition: 'arcane' | 'divine' | 'occult' | 'primal';
    type: 'prepared' | 'spontaneous';
    /** Spell slots: index = character level - 1, inner index = spell rank - 1 (0 = none / bounded) */
    slots: number[][];
}

export interface CustomClass {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    /** Hit points per level (before Constitution) */
    hp: number;
    /** Skill points: additional trained skills beyond the fixed ones (Pathbuilder "skill points") */
    skillPoints: number;
    /** Key ability options (1 or 2) */
    keyAbilities: AbilityName[];
    /** Every feat carrying one of these traits is also offered as a class feat */
    additionalFeatTraits: string[];
    perception: Proficiency;
    fortitude: Proficiency;
    reflex: Proficiency;
    will: Proficiency;
    attacks: { simple: Proficiency; martial: Proficiency; advanced: Proficiency; unarmed: Proficiency };
    defenses: { unarmored: Proficiency; light: Proficiency; medium: Proficiency; heavy: Proficiency };
    /** Fixed trained skills (names) */
    trainedSkills: string[];
    classFeatLevels: number[];
    skillFeatLevels: number[];
    skillIncreaseLevels: number[];
    generalFeatLevels: number[];
    ancestryFeatLevels: number[];
    /** Does the class have a class DC (trained from 1st level)? */
    hasClassDC: boolean;
    /** Class DC rank steps: from `level` on the rank is `rank` (until the next step). Empty = trained from 1st level. */
    classDCSteps?: CustomClassDCStep[];
    spellcasting?: CustomClassSpellcasting;
    features: CustomClassFeature[];
    /** Custom specials assigned to a level (their effects apply from that level) */
    specials: CustomClassSpecialGrant[];
    source?: string;
    effects: CustomEffect[];
}
