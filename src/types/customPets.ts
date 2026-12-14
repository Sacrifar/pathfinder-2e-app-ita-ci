/**
 * Custom pets (Pathbuilder "Custom Pack > Custom Pets"): animal companions, specific familiars, eidolons and
 * "other" companions. They live in their own library (localStorage `pf2e-custom-pets`, utils/customPets.ts),
 * export/import together with the Custom Pack and are converted to the same templates the official pets use
 * (data/pets.ts), so their statistics are computed by the same functions.
 */

import type { Proficiency, Speed } from './character';

export const CUSTOM_PET_PREFIX = 'custom:';
export const CUSTOM_PETS_VERSION = 1;

export type CustomPetSize = 'tiny' | 'small' | 'medium' | 'large' | 'huge';
export type CustomPetDie = 'd4' | 'd6' | 'd8' | 'd10' | 'd12';
export type CustomPetTradition = 'arcane' | 'divine' | 'occult' | 'primal' | '';
export type CustomCompanionSkill = 'acrobatics' | 'athletics' | 'intimidation' | 'stealth' | 'survival' | 'performance' | 'religion' | 'warfare-lore';

/** Attribute MODIFIERS (not scores) */
export interface CustomPetAttributes { str: number; dex: number; con: number; int: number; wis: number; cha: number }

export interface CustomPetAttack {
    name: string;
    nameIt?: string;
    die: CustomPetDie;
    damageType: string;
    traits: string[];
}

/** A named ability (special, support benefit, advanced maneuver, awarded ability, eidolon ability) */
export interface CustomPetAbilityText {
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    actionType: 'passive' | 'action' | 'reaction' | 'free';
    /** 1-3 for `action` */
    actionCost?: number;
}

interface CustomPetBase {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    source?: string;
}

export interface CustomAnimalCompanion extends CustomPetBase {
    hp: number;
    size: CustomPetSize;
    /** The young companion may also be one size larger */
    canBeLarger: boolean;
    attributes: CustomPetAttributes;
    attacks: CustomPetAttack[];
    /** Skill the companion is trained in (expert once mature) */
    skill: CustomCompanionSkill;
    /** Senses, free text, comma separated (e.g. "low-light vision, scent 30 ft") */
    senses: string;
    special?: CustomPetAbilityText;
    support?: CustomPetAbilityText;
    advanced?: CustomPetAbilityText;
    speed: Speed;
}

export interface CustomFamiliar extends CustomPetBase {
    /** Ids of the official familiar abilities it must have (data/pets.ts familiarAbilities) */
    requiredAbilities: string[];
    /** "Familiar special": extra entries always on the sheet */
    specials: CustomPetAbilityText[];
    /** "Awarded abilities": abilities it gets besides the daily ones */
    awarded: CustomPetAbilityText[];
}

export interface CustomEidolonType {
    name: string;
    nameIt?: string;
    attributes: CustomPetAttributes;
    /** Item bonus to AC and Dexterity cap of the type */
    acBonus: number;
    dexCap: number;
}

export interface CustomEidolon extends CustomPetBase {
    tradition: CustomPetTradition;
    speed: Speed;
    canBeSmall: boolean;
    /** Two skills the summoner is trained in */
    skills: string[];
    senses: string;
    initial?: CustomPetAbilityText;
    symbiosis?: CustomPetAbilityText;
    transcendence?: CustomPetAbilityText;
    /** One or two types: the first is the default (Strength key attribute), the second the Dexterity one */
    types: CustomEidolonType[];
    attacks: CustomPetAttack[];
}

export interface CustomOtherRanks {
    fortitude: Proficiency;
    reflex: Proficiency;
    will: Proficiency;
    perception: Proficiency;
    unarmored: Proficiency;
    unarmed: Proficiency;
}

/** Companion with its own fixed ranks (no young/mature/nimble progression) */
export interface CustomOtherCompanion extends CustomPetBase {
    /** Minimum level of the character to take it */
    minLevel: number;
    hp: number;
    size: CustomPetSize;
    attributes: CustomPetAttributes;
    ranks: CustomOtherRanks;
    attacks: CustomPetAttack[];
    senses: string;
    special?: CustomPetAbilityText;
    speed: Speed;
}

export type CustomPetKind = 'animalCompanions' | 'familiars' | 'eidolons' | 'others';

export interface CustomPetLibrary {
    version: number;
    animalCompanions: CustomAnimalCompanion[];
    familiars: CustomFamiliar[];
    eidolons: CustomEidolon[];
    others: CustomOtherCompanion[];
}

export type CustomPetDef = CustomAnimalCompanion | CustomFamiliar | CustomEidolon | CustomOtherCompanion;
