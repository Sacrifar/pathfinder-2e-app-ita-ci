/**
 * Custom Pack: homebrew content library (feats, heritages, specials, backgrounds) shared by every character.
 * The library lives in localStorage (`pf2e-custom-pack`); characters reference definitions by id (`custom:<slug>`).
 * Effects are plain data (`CustomEffect`) applied by utils/customEffects.ts inside recalculateCharacter.
 */

import type { AbilityName, CreatureSize, Proficiency } from './character';
import type { CustomSpell } from './customSpells';
import type { CustomAncestry } from './customAncestry';
import type { CustomClass } from './customClass';
import type { CustomMaterial } from './customMaterials';

export const CUSTOM_ID_PREFIX = 'custom:';
export const CUSTOM_PACK_VERSION = 1;

export type CustomBonusType = 'status' | 'circumstance' | 'item' | 'untyped';

/** Numeric value: a number, or a formula (`@actor.level`, `floor(@actor.level/2)`) / the alias `half-level`, `level`. */
export type CustomValue = number | string;

export type CustomBonusTarget =
    | 'skill'          // `skill` = skill name (lowercase), or 'all' for every skill
    | 'ability'        // `ability` = one ability, or 'all'
    | 'save'           // `save` = fortitude/reflex/will, or 'all'
    | 'perception'
    | 'ac'
    | 'initiative'
    | 'speed'
    | 'max-hp'
    | 'attack'         // weapon attack rolls
    | 'damage'         // weapon damage; `weaponTraits` restricts it (optional roll modifier when set)
    | 'spell-attack'
    | 'spell-dc';

interface EffectBase {
    /** The effect starts working at this character level (default: when the source is taken) */
    minLevel?: number;
}

/** Effects that may be switched on by a situation: with `condition` they become optional/ticked modifiers, never always-on. */
interface ConditionalEffectBase extends EffectBase {
    condition?: string;
}

export interface CustomBonusEffect extends ConditionalEffectBase {
    kind: 'bonus';
    target: CustomBonusTarget;
    bonusType: CustomBonusType;
    value: CustomValue;
    skill?: string;
    ability?: AbilityName | 'all';
    save?: 'fortitude' | 'reflex' | 'will' | 'all';
    /** Weapon trait filter (damage / attack): applies to Strikes whose weapon has AT LEAST ONE of these traits (parameters such as `-d8` ignored) */
    weaponTraits?: string[];
}
export interface CustomTempHpEffect extends EffectBase { kind: 'temp-hp'; value: CustomValue }
export interface CustomSetProficiencyEffect extends EffectBase {
    kind: 'set-proficiency';
    category: 'skill' | 'save' | 'perception' | 'weapon' | 'armor' | 'spell-attack' | 'spell-dc';
    /** skill name, fortitude/reflex/will, weapon category (simple/martial/advanced/unarmed), armor category (light/medium/heavy/unarmored). `spell-attack` / `spell-dc`: no name; the sheet has ONE spellcasting proficiency for both, so either raises both */
    name?: string;
    rank: Proficiency;
}
export interface CustomResistanceEffect extends ConditionalEffectBase { kind: 'resistance' | 'weakness'; damageType: string; value: CustomValue }
export interface CustomImmunityEffect extends ConditionalEffectBase { kind: 'immunity'; immunityType: string }
/** Grants a movement Speed (`value` feet, or 'land' = equal to the land Speed); never lowers an existing one */
export interface CustomSpeedEffect extends ConditionalEffectBase { kind: 'speed'; move: 'swim' | 'fly' | 'climb' | 'burrow'; value: number | 'land' }
/** Extra damage dice on weapon Strikes (`diceNumber`d`die` of `damageType`), optionally only for weapons with one of `weaponTraits` */
export interface CustomExtraDamageEffect extends ConditionalEffectBase {
    kind: 'extra-damage';
    diceNumber: number;
    die: 4 | 6 | 8 | 10 | 12;
    damageType: string;
    weaponTraits?: string[];
}
export interface CustomSizeEffect extends EffectBase { kind: 'size'; size: CreatureSize }
/** Adds to the ability MODIFIER (like Pathbuilder): +1 = +2 to the score */
export interface CustomAbilityModifierEffect extends EffectBase { kind: 'ability-modifier'; ability: AbilityName; value: number }
export interface CustomMaxDexCapEffect extends EffectBase { kind: 'max-dex-cap'; value: number }
export interface CustomFocusPointEffect extends EffectBase { kind: 'focus-point'; value: number }
export interface CustomFocusSpellEffect extends EffectBase { kind: 'focus-spell'; spellId: string }
export interface CustomInnateSpellEffect extends EffectBase {
    kind: 'innate-spell';
    spellId: string;
    tradition: 'arcane' | 'divine' | 'occult' | 'primal';
    uses?: number;
    heightenedRank?: number;
    keyAbility?: AbilityName;
}
export interface CustomSenseEffect extends ConditionalEffectBase { kind: 'sense'; sense: string; acuity?: 'precise' | 'imprecise' | 'vague'; range?: number }
export interface CustomLanguageEffect extends EffectBase { kind: 'language'; language: string }
export interface CustomTrainedSkillEffect extends EffectBase { kind: 'trained-skill'; skill: string }

export type CustomEffect =
    | CustomBonusEffect
    | CustomTempHpEffect
    | CustomSetProficiencyEffect
    | CustomResistanceEffect
    | CustomImmunityEffect
    | CustomSpeedEffect
    | CustomExtraDamageEffect
    | CustomSizeEffect
    | CustomAbilityModifierEffect
    | CustomMaxDexCapEffect
    | CustomFocusPointEffect
    | CustomFocusSpellEffect
    | CustomInnateSpellEffect
    | CustomSenseEffect
    | CustomLanguageEffect
    | CustomTrainedSkillEffect;

export type CustomEffectKind = CustomEffect['kind'];

export type CustomRequirement =
    | { type: 'feat'; featName: string }
    | { type: 'proficiency'; skill: string; rank: Proficiency }
    | { type: 'ability'; ability: AbilityName; score: number }
    | { type: 'special'; text: string };

export type CustomFeatCategory = 'ancestry' | 'class' | 'skill' | 'general' | 'archetype' | 'bonus';

interface CustomEntityBase {
    /** Always `custom:<slug>` */
    id: string;
    name: string;
    nameIt?: string;
    description: string;
    descriptionIt?: string;
    traits: string[];
    effects: CustomEffect[];
}

export interface CustomFeat extends CustomEntityBase {
    actionType: 'passive' | 'action' | 'reaction' | 'free';
    /** 1-3 for `action` */
    actionCost?: number;
    level: number;
    /** How many times it can be taken: 1 (default), N, or 0 = unlimited */
    timesTakable: number;
    requirements: CustomRequirement[];
    /** Optional explicit feat type; otherwise derived from the traits (see data/customPackLoaded.ts) */
    category?: CustomFeatCategory;
}

export interface CustomHeritage extends CustomEntityBase {
    /** Ancestry name the heritage belongs to (e.g. 'Human'); empty/undefined = versatile heritage */
    ancestry?: string;
}

/** 'Unassigned' = a standalone special granted like a feat; otherwise a choice of a subclass type (see CUSTOM_SPECIAL_SUBCLASS_TYPES) */
export interface CustomSpecial extends CustomEntityBase {
    specialType: 'Unassigned' | string;
    level: number;
    actionType?: 'passive' | 'action' | 'reaction' | 'free';
    actionCost?: number;
}

export interface CustomBackground extends CustomEntityBase {
    skills: string[];
    lore?: string;
    /** Two ability names offered as boosts */
    boosts?: AbilityName[];
    /** Background feat: id (slug or `custom:`) or name */
    featId?: string;
    /** Extra info of the background feat (Pathbuilder: e.g. the skill chosen for Assurance) */
    featExtra?: string;
    /** Backstory / flavour text (shown with the description) */
    story?: string;
    /** Source / book label shown in the picker */
    source?: string;
}

/** Reusable buff of the personal library (Pathbuilder "Add Custom Buff"): applied to a sheet as a snapshot of its effects */
export interface CustomBuffDef extends CustomEntityBase {
    /** Optional duration note in rounds; undefined = permanent */
    duration?: number;
}

export interface CustomPack {
    version: number;
    feats: CustomFeat[];
    heritages: CustomHeritage[];
    specials: CustomSpecial[];
    backgrounds: CustomBackground[];
    /** Personal buff library (older stored packs have none: sanitize fills it) */
    buffs: CustomBuffDef[];
    /** Custom spells (older stored packs have none: sanitize fills it) */
    spells: CustomSpell[];
    /** Custom ancestries (older stored packs have none) */
    ancestries?: CustomAncestry[];
    /** Custom classes (older stored packs have none) */
    classes?: CustomClass[];
    /** Custom materials (older stored packs have none) */
    materials?: CustomMaterial[];
}

/** Definitions a character uses, bundled with its export */
export interface CustomPackSubset {
    feats?: CustomFeat[];
    heritages?: CustomHeritage[];
    specials?: CustomSpecial[];
    backgrounds?: CustomBackground[];
    buffs?: CustomBuffDef[];
    spells?: CustomSpell[];
    ancestries?: CustomAncestry[];
    classes?: CustomClass[];
    materials?: CustomMaterial[];
}

/**
 * Special types that are a choice of a class subclass: label -> class name + keyword of the subclass type
 * (matched against the type's name/tag in data/classSpecializations.ts). Other labels are stored but offered nowhere.
 */
export const CUSTOM_SPECIAL_SUBCLASS_TYPES: Record<string, { className: string; typeKeyword: string }> = {
    'Alchemist Research Field': { className: 'Alchemist', typeKeyword: '' },
    'Barbarian Instinct': { className: 'Barbarian', typeKeyword: '' },
    'Bard Muse': { className: 'Bard', typeKeyword: '' },
    'Champion Cause': { className: 'Champion', typeKeyword: '' },
    'Cleric Doctrine': { className: 'Cleric', typeKeyword: '' },
    'Druid Order': { className: 'Druid', typeKeyword: '' },
    'Gunslinger Way': { className: 'Gunslinger', typeKeyword: '' },
    'Investigator Methodology': { className: 'Investigator', typeKeyword: '' },
    'Magus Hybrid Study': { className: 'Magus', typeKeyword: '' },
    'Oracle Mystery': { className: 'Oracle', typeKeyword: '' },
    'Ranger Edge': { className: 'Ranger', typeKeyword: '' },
    'Rogue Racket': { className: 'Rogue', typeKeyword: '' },
    'Sorcerer Bloodline': { className: 'Sorcerer', typeKeyword: '' },
    'Swashbuckler Style': { className: 'Swashbuckler', typeKeyword: '' },
    'Witch Patron': { className: 'Witch', typeKeyword: '' },
    'Wizard Thesis': { className: 'Wizard', typeKeyword: 'thesis' },
};
/** Labels stored in the pack but not offered by any picker (the subclass system has no equivalent list) */
export const CUSTOM_SPECIAL_UNSUPPORTED_TYPES = [
    'Inventor Armor Modification', 'Inventor Construct Modification', 'Inventor Weapon Modification',
    'Witch Basic Lesson', 'Witch Greater Lesson', 'Witch Major Lesson', 'Mythic Calling', 'Wizard Curriculum',
] as const;
