/**
 * Inventor construct companion (Guns & Gears Remastered, "Construct Companions", p. 32-33).
 *
 * Derived entirely from the character: the stage comes from the Prototype / Advanced / Incredible / Paragon
 * Companion feats the character has at the current level (builder invariant: feats are never deleted, effects above
 * the level are ignored), the initial construct modification from `character.inventorModifications`, and the
 * stored choices (size, second attack damage type, current HP) from `character.inventorConstruct`.
 */
import type { Character } from '../types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getActiveWeaponModifications, getOffensiveBoostDice } from './inventorWeapon';
import { getInventorInnovation } from './inventorInnovation';

/** The entry must be effective: active (Free Archetype) and taken at a level <= the character's (a future-level entry stays in `feats` but gives nothing). */
const hasEffectiveFeat = characterHasEffectiveFeatId;

export type ConstructStage = 'prototype' | 'advanced' | 'incredible' | 'paragon';
export type ConstructSize = 'small' | 'medium' | 'large';
export type ConstructRank = 'untrained' | 'trained' | 'expert' | 'master';

export interface InventorConstructState {
    size?: ConstructSize;
    /** Damage type of the second (agile, finesse) unarmed attack */
    secondAttackType?: 'slashing' | 'piercing';
    /** Damage type of the Projectile Launcher's ranged attack (Guns & Gears: «bludgeoning or piercing», chosen with the modification) */
    launcherDamageType?: 'bludgeoning' | 'piercing';
    currentHp?: number;
    /** Times the construct became broken (0 HP) in the current 10-minute period; more than two destroys it */
    brokenCount?: number;
}

export type ConstructCondition = 'ok' | 'broken' | 'destroyed';

/**
 * Construct at 0 HP is broken (not destroyed): it uses the dying-like rules, and when it becomes broken more than
 * twice within 10 minutes it is destroyed and must be rebuilt (a day of downtime, Crafting check). The player sets
 * the HP and the counter by hand (the app tracks no time).
 */
export function getConstructCondition(state: InventorConstructState | undefined, maxHp: number): ConstructCondition {
    if ((state?.brokenCount ?? 0) > 2) return 'destroyed';
    const hp = Math.min(state?.currentHp ?? maxHp, maxHp);
    return hp <= 0 ? 'broken' : 'ok';
}

const FEAT_IDS = {
    prototype: '8zHsIubGREIrGfAA',   // prototype-companion, level 1
    advanced: 'cTR67ZKDD1EKntXw',    // advanced-construct-companion, level 4
    incredible: '58LYCoLrCzG2Ll8b',  // incredible-construct-companion, level 8
    paragon: 'R5hdEbfKdIVAQs24',     // paragon-companion, level 14
};

const RANK_BONUS: Record<ConstructRank, number> = { untrained: 0, trained: 2, expert: 4, master: 6 };

export interface ConstructAttack {
    name: string;
    damage: string;        // e.g. "2d8+2"
    damageType: string;
    traits: string[];
    attackBonus: number;
    range?: number;
    /** Offensive Boost (level 9): extra damage dice of the chosen type on the construct's Strikes */
    boost?: { dice: string; damageType: string };
}

export interface ConstructStats {
    stage: ConstructStage;
    level: number;
    size: ConstructSize;
    modifiers: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
    hp: number;
    ac: number;
    saves: { fortitude: number; reflex: number; will: number };
    perception: number;
    skills: Array<{ name: string; rank: ConstructRank; bonus: number }>;
    speeds: { land: number; swim?: number };
    senses: string[];
    attacks: ConstructAttack[];
    magical: boolean;
    immunities: string[];
}

/** True when the character has a construct companion (construct innovation, or the Prototype Companion feat). */
export function hasConstructCompanion(character: Character): boolean {
    if (getInventorInnovation(character)?.id === 'construct') return true;
    return character.level >= 1 && hasEffectiveFeat(character, FEAT_IDS.prototype);
}

export function getConstructStage(character: Character): ConstructStage {
    const has = (id: string, level: number) => character.level >= level && hasEffectiveFeat(character, id);
    if (has(FEAT_IDS.paragon, 14)) return 'paragon';
    if (has(FEAT_IDS.incredible, 8)) return 'incredible';
    if (has(FEAT_IDS.advanced, 4)) return 'advanced';
    return 'prototype';
}

const STAGE_ORDER: ConstructStage[] = ['prototype', 'advanced', 'incredible', 'paragon'];
const atLeast = (stage: ConstructStage, min: ConstructStage) => STAGE_ORDER.indexOf(stage) >= STAGE_ORDER.indexOf(min);

/** Initial construct modifications the character has (Construct Innovation only). */
function constructMods(character: Character): Set<string> {
    if (getInventorInnovation(character)?.id !== 'construct') return new Set();
    return new Set(getActiveWeaponModifications(character));
}

export function calculateConstructStats(character: Character): ConstructStats | undefined {
    if (!hasConstructCompanion(character)) return undefined;
    const level = character.level;
    const stage = getConstructStage(character);
    const state = character.inventorConstruct || {};
    const mods = constructMods(character);

    // Attribute modifiers: Str +3, Dex +3, Con +2, Int -4, Wis +1, Cha 0; advanced +1, incredible +2, paragon +1
    const boost = (atLeast(stage, 'advanced') ? 1 : 0) + (atLeast(stage, 'incredible') ? 2 : 0) + (atLeast(stage, 'paragon') ? 1 : 0);
    const modifiers = { str: 3 + boost, dex: 3 + boost, con: 2 + boost, int: -4, wis: 1 + boost, cha: 0 };

    const rank = (adv: ConstructRank, inc: ConstructRank, par: ConstructRank, base: ConstructRank = 'trained'): ConstructRank =>
        atLeast(stage, 'paragon') ? par : atLeast(stage, 'incredible') ? inc : atLeast(stage, 'advanced') ? adv : base;
    const prof = (r: ConstructRank) => level + RANK_BONUS[r];

    const saveRank = rank('expert', 'expert', 'master');
    const perceptionRank = rank('expert', 'expert', 'master');
    const physicalRank = rank('trained', 'expert', 'master'); // Athletics, Acrobatics
    const unarmedRank: ConstructRank = atLeast(stage, 'paragon') ? 'expert' : 'trained';
    const armorRank: ConstructRank = atLeast(stage, 'paragon') ? 'expert' : 'trained';

    // Intimidation / Stealth / Survival: trained at advanced; Wonder Gears (construct innovation) trained earlier, expert at advanced
    const wonder = mods.has('Wonder Gears');
    const trio: ConstructRank = atLeast(stage, 'advanced') ? (wonder ? 'expert' : 'trained') : (wonder ? 'trained' : 'untrained');

    const skills = [
        { name: 'Acrobatics', rank: physicalRank, ability: modifiers.dex },
        { name: 'Athletics', rank: physicalRank, ability: modifiers.str },
        { name: 'Intimidation', rank: trio, ability: modifiers.cha },
        { name: 'Stealth', rank: trio, ability: modifiers.dex },
        { name: 'Survival', rank: trio, ability: modifiers.wis },
    ].map(s => ({ name: s.name, rank: s.rank, bonus: s.ability + (s.rank === 'untrained' ? 0 : prof(s.rank)) }));

    // Damage: one die at prototype, two at advanced, three at paragon; +2 (incredible) / +4 (paragon) damage; magical from incredible
    const dice = atLeast(stage, 'paragon') ? 3 : atLeast(stage, 'advanced') ? 2 : 1;
    const extra = atLeast(stage, 'paragon') ? 4 : atLeast(stage, 'incredible') ? 2 : 0;
    const secondType = state.secondAttackType || 'slashing';
    const fmt = (d: number, die: number, bonus: number) => `${d}d${die}${bonus ? `+${bonus}` : ''}`;
    const attacks: ConstructAttack[] = [
        {
            name: 'Slam', damage: fmt(dice, 8, modifiers.str + extra), damageType: 'bludgeoning', traits: [],
            attackBonus: modifiers.str + prof(unarmedRank),
        },
        {
            name: secondType === 'piercing' ? 'Spike' : 'Blade', damage: fmt(dice, 6, modifiers.str + extra), damageType: secondType,
            traits: ['agile', 'finesse'], attackBonus: modifiers.dex + prof(unarmedRank),
        },
    ];
    if (mods.has('Projectile Launcher')) {
        // Propulsive (Player Core): half the Strength modifier to damage if positive, the full modifier if negative
        const propulsive = modifiers.str > 0 ? Math.floor(modifiers.str / 2) : modifiers.str;
        // Bludgeoning unless piercing was chosen (a stored value of another type is ignored)
        const launcherType = state.launcherDamageType === 'piercing' ? 'piercing' : 'bludgeoning';
        attacks.push({
            name: 'Launcher', damage: fmt(dice, 4, propulsive + extra), damageType: launcherType, traits: ['propulsive'],
            attackBonus: modifiers.dex + prof(unarmedRank), range: 30,
        });
    }

    const offBoost = getOffensiveBoostDice(character);
    if (offBoost) for (const a of attacks) a.boost = offBoost;

    const size: ConstructSize = mods.has('Increased Size')
        ? 'large'
        : atLeast(stage, 'advanced') ? (state.size || 'medium') : (state.size === 'small' ? 'small' : 'medium');

    const hp = 10 + (6 + modifiers.con) * level;
    const senses = ['precise vision', 'imprecise hearing', 'vague touch'];
    if (mods.has('Sensory Array')) senses.push('low-light vision', 'darkvision', 'imprecise tremorsense 30 ft');

    return {
        stage, level, size, modifiers, hp,
        ac: 10 + modifiers.dex + prof(armorRank),
        saves: {
            fortitude: modifiers.con + prof(saveRank),
            reflex: modifiers.dex + prof(saveRank),
            will: modifiers.wis + prof(saveRank),
        },
        perception: modifiers.wis + prof(perceptionRank),
        skills,
        speeds: { land: mods.has('Accelerated Mobility') ? 40 : 25, ...(mods.has('Amphibious Construction') ? { swim: 25 } : {}) },
        senses,
        attacks,
        magical: atLeast(stage, 'incredible'),
        immunities: ['bleed', 'death effects', 'disease', 'doomed', 'drained', 'fatigued', 'healing', 'nonlethal attacks', 'paralyzed', 'poison', 'sickened', 'unconscious', 'vitality', 'void'],
    };
}
