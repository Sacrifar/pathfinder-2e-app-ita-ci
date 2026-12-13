/**
 * Inventor construct companion (Guns & Gears Remastered, "Construct Companions", p. 32-33).
 *
 * Derived entirely from the character: the stage comes from the Prototype / Advanced / Incredible / Paragon
 * Companion feats the character has at the current level (builder invariant: feats are never deleted, effects above
 * the level are ignored), the construct modifications (initial, Breakthrough, Revolutionary) from
 * `character.inventorModifications`, and the stored choices (size, second attack damage type, current HP and the choices of the
 * modifications) from `character.inventorConstruct`.
 */
import type { Character } from '../types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { addModificationTraits, getActiveWeaponModifications, getOffensiveBoostDice } from './inventorWeapon';
import { getInventorInnovation, hasRevolutionaryInnovation } from './inventorInnovation';
import { getClassFeatureByName, getInventorModificationOptions, modSlug } from '../data/classFeatures';
import { CONSTRUCT_MODIFICATION_LIST } from '../data/inventorConstructMods';
import { runeOutcomeNotes, runePersistentModifiers } from './runePersistent';
import type { SourcedOutcomeNote } from './strikeOutcomeNotes';
import type { OptionalRollModifier } from './situationalEffects';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { ARMOR_RUNE_EFFECTS, ENERGY_RUNES, RUNE_ENERGY_TYPES, SOARING_FLY_BONUS, type RuneSituation } from '../data/armorRuneEffects';

export { RUNE_ENERGY_TYPES, type RuneSituation };

/** The entry must be effective: active (Free Archetype) and taken at a level <= the character's (a future-level entry stays in `feats` but gives nothing). */
const hasEffectiveFeat = characterHasEffectiveFeatId;

export type ConstructStage = 'prototype' | 'advanced' | 'incredible' | 'paragon';
export type ConstructSize = 'small' | 'medium' | 'large';
export type ConstructRank = 'untrained' | 'trained' | 'expert' | 'master' | 'legendary';
export type ConstructAttackKey = 'slam' | 'second' | 'launcher';

export interface InventorConstructState {
    size?: ConstructSize;
    /** Damage type of the second (agile, finesse) unarmed attack */
    secondAttackType?: 'slashing' | 'piercing';
    /** Damage type of the Projectile Launcher's ranged attack (Guns & Gears: «bludgeoning or piercing», chosen with the modification) */
    launcherDamageType?: 'bludgeoning' | 'piercing';
    /** Turret Configuration: the construct is in turret form (1 action, manipulate); ignored without the modification and the Projectile Launcher */
    turretMode?: boolean;
    /** Wall Configuration: the construct is a wall (2 actions, manipulate); ignored without the modification */
    wallMode?: boolean;
    /** Antimagic Construction: the numbers shown are those against spells */
    antimagicActive?: boolean;
    /** Advanced Weaponry: the unarmed attack and the initial weapon modification it gains */
    advancedWeaponry?: { attack?: ConstructAttackKey; modification?: string; nonlethal?: boolean };
    /** Miracle Gears: the two Intelligence- or Charisma-based skills, and the language learned */
    miracleSkills?: string[];
    miracleLanguage?: string;
    /** Runic Keystone: the property rune held, `weapon:<id>` or `armor:<id>` */
    runicRune?: string;
    /** Runic Keystone: the damage dice of a weapon rune are on (as the rune switch of the character's weapons) */
    runicDamage?: boolean;
    /** Runic Keystone: the situation of the armor rune's bonus holds (see ConstructStats.runeSituation) */
    runicSituational?: boolean;
    /** Runic Keystone: the energy type of an Energy-Resistant or Energy-Absorbing rune */
    runicEnergy?: string;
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

const RANK_BONUS: Record<ConstructRank, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };

/** Miracle Gears: the Intelligence- and Charisma-based skills (the character's Lore skills are added to them) */
const MIRACLE_SKILLS = ['Arcana', 'Crafting', 'Deception', 'Diplomacy', 'Intimidation', 'Occultism', 'Performance', 'Society'];
const CHARISMA_SKILLS = ['Deception', 'Diplomacy', 'Intimidation', 'Performance'];

export interface ConstructAttack {
    /** Stable key of the attack: the name of the second one follows its damage type */
    key: ConstructAttackKey;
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
    speeds: { land: number; swim?: number; climb?: number; fly?: number };
    senses: string[];
    /** Construct modifications that apply now (names), in the order of the list */
    modifications: string[];
    /** Resistant Coating, and the resistances of an armor rune in the Runic Keystone */
    resistances: Array<{ type: string; value: number; except?: 'adamantine' }>;
    /** Armor rune bonus that holds only in a situation; `active`: the numbers are those of that situation. `dc`: Fortitude DC against forced movement */
    runeSituation?: { kind: RuneSituation; value: number; active: boolean; dc?: number };
    /** Energy-Resistant and Energy-Absorbing runes: the type chosen */
    runeEnergy?: { type?: string };
    /** Antimagic Construction; `active`: AC and saves are those against spells */
    antimagic?: { active: boolean };
    /** Wall Configuration; `active`: the construct is a wall (AC with off-guard and -2 status) */
    wall?: { active: boolean };
    /** Advanced Weaponry: what each attack may gain, and the choice that applies */
    /** `nonlethal`: defined when the modification offers the nonlethal trait as a choice */
    advancedWeaponry?: { targets: Array<{ key: ConstructAttackKey; modifications: string[] }>; attack?: ConstructAttackKey; modification?: string; nonlethal?: boolean };
    /** Miracle Gears: the skills that may be picked, the picks and the language */
    miracle?: { options: string[]; skills: string[]; language?: string };
    /** Runic Keystone: the rune held (a known one) and whether its damage dice are on the attacks */
    runic?: { rune?: string; active: boolean };
    /** Runic Keystone: the rolls of their own the held weapon rune adds to every Strike (persistent damage on a critical hit) */
    runeStrikeModifiers?: OptionalRollModifier[];
    /** Runic Keystone: what the held weapon rune does to the target with nothing to roll, for the outcome of every Strike's attack roll */
    runeStrikeNotes?: SourcedOutcomeNote[];
    attacks: ConstructAttack[];
    magical: boolean;
    immunities: string[];
    /** Turret Configuration with the Projectile Launcher: what the turret form gives; `active` when the construct is in that form */
    turret?: { active: boolean; damage: string; range: number };
    /** In turret form the construct is immobilized: its Speeds are 0 */
    immobilized: boolean;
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

/**
 * Construct modifications that apply (Construct Innovation only): chosen, at or above their level, and with the modification they ask
 * for applying too. The list is ordered by level, so a prerequisite is decided before what needs it.
 */
function constructMods(character: Character): Set<string> {
    const active = new Set<string>();
    if (getInventorInnovation(character)?.id !== 'construct') return active;
    const chosen = new Set(getActiveWeaponModifications(character));
    for (const mod of CONSTRUCT_MODIFICATION_LIST) {
        if (!chosen.has(mod.name) || character.level < mod.level) continue;
        if (mod.requires && !mod.requires.some(slug => [...active].some(name => modSlug(name) === slug))) continue;
        active.add(mod.name);
    }
    return active;
}

/**
 * Advanced Weaponry: the initial weapon modifications an unarmed attack meets. An unarmed attack is never a simple weapon (Complex
 * Simplicity) and is not held in a hand (Dynamic Weighting).
 */
function unarmedModifications(ranged: boolean): string[] {
    return getInventorModificationOptions('weapon', 1).map(o => o.name).filter(name => {
        const tags = getClassFeatureByName(name)?.otherTags || [];
        return !tags.includes('simple-weapon') && !tags.includes('one-handed') && !tags.includes(ranged ? 'melee' : 'ranged');
    });
}

/** The formula a Strike of the construct rolls: the Offensive Boost dice are kept beside the damage (`boost`) and are rolled with it */
export function constructRollDamage(attack: Pick<ConstructAttack, 'damage' | 'boost'>): string {
    return attack.boost ? `${attack.damage} + ${attack.boost.dice} ${attack.boost.damageType}` : attack.damage;
}

/** Runic Keystone: the property rune held, when it is one the app knows. It holds one: a rune that takes two places does not fit */
export function getConstructRune(value: string | undefined) {
    const [kind, id] = (value || '').split(':');
    if (kind === 'weapon' && PROPERTY_RUNES[id]) return { kind: 'weapon' as const, rune: PROPERTY_RUNES[id], damage: PROPERTY_RUNES[id].damage };
    const armor = kind === 'armor' ? ARMOR_PROPERTY_RUNES[id] : undefined;
    if (armor && !(armor.slots && armor.slots > 1)) return { kind: 'armor' as const, rune: armor, damage: undefined };
    return undefined;
}

/** Weapon modifications whose nonlethal trait is a choice, with the roll option of their rule */
const NONLETHAL_CHOICE: Record<string, string> = { 'Modular Head': 'nonlethal-modular-head', 'Pacification Tools': 'nonlethal-pacification-tools' };

export function calculateConstructStats(character: Character): ConstructStats | undefined {
    if (!hasConstructCompanion(character)) return undefined;
    const level = character.level;
    const stage = getConstructStage(character);
    const state = character.inventorConstruct || {};
    const mods = constructMods(character);

    // Attribute modifiers: Str +3, Dex +3, Con +2, Int -4, Wis +1, Cha 0; advanced +1, incredible +2, paragon +1
    const boost = (atLeast(stage, 'advanced') ? 1 : 0) + (atLeast(stage, 'incredible') ? 2 : 0) + (atLeast(stage, 'paragon') ? 1 : 0);
    const modifiers = { str: 3 + boost, dex: 3 + boost, con: 2 + boost, int: mods.has('Miracle Gears') ? -2 : -4, wis: 1 + boost, cha: 0 };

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
    let trio: ConstructRank = atLeast(stage, 'advanced') ? (wonder ? 'expert' : 'trained') : (wonder ? 'trained' : 'untrained');
    // Marvelous Gears (asks for Wonder Gears): expert, or master where already expert; with Revolutionary Innovation one rank more
    if (mods.has('Marvelous Gears')) {
        const wasExpert = trio === 'expert';
        trio = hasRevolutionaryInnovation(character) ? (wasExpert ? 'legendary' : 'master') : (wasExpert ? 'master' : 'expert');
    }

    const skillRows: Array<{ name: string; rank: ConstructRank; ability: number }> = [
        { name: 'Acrobatics', rank: physicalRank, ability: modifiers.dex },
        { name: 'Athletics', rank: physicalRank, ability: modifiers.str },
        { name: 'Intimidation', rank: trio, ability: modifiers.cha },
        { name: 'Stealth', rank: trio, ability: modifiers.dex },
        { name: 'Survival', rank: trio, ability: modifiers.wis },
    ];
    let miracle: ConstructStats['miracle'];
    if (mods.has('Miracle Gears')) {
        const lores = (character.skills || []).map(s => s.name).filter(name => /lore$/i.test(name));
        const options = [...MIRACLE_SKILLS, ...lores];
        const picks = [...new Set((state.miracleSkills || []).filter(name => options.includes(name)))].slice(0, 2);
        for (const name of picks) {
            const row = skillRows.find(r => r.name === name);
            if (row) row.rank = 'legendary';
            else skillRows.push({ name, rank: 'legendary', ability: CHARISMA_SKILLS.includes(name) ? modifiers.cha : modifiers.int });
        }
        const language = state.miracleLanguage && character.languages?.includes(state.miracleLanguage) ? state.miracleLanguage : undefined;
        miracle = { options, skills: picks, language };
    }
    // Runic Keystone: «An armor property rune affects your innovation itself if it would affect the wearer of the armor»
    const held = mods.has('Runic Keystone') ? getConstructRune(state.runicRune) : undefined;
    const armorRune = held?.kind === 'armor' ? held.rune : undefined;
    let effect = armorRune ? ARMOR_RUNE_EFFECTS[armorRune.id] : undefined;
    // a bonus to a skill the construct does not have offers nothing
    if (effect?.skill === 'Diplomacy' && !skillRows.some(s => s.name === 'Diplomacy')) effect = undefined;
    const situationActive = !!effect?.situation && !!state.runicSituational;
    const runeBonus = (target: string) => effect?.skill === target && (!effect.situation || situationActive) ? effect.value : 0;
    const magicBonus = situationActive && effect?.situation === 'magic' ? effect.value : 0;
    const skills = skillRows.map(s => ({ name: s.name, rank: s.rank, bonus: s.ability + (s.rank === 'untrained' ? 0 : prof(s.rank)) + runeBonus(s.name) }));
    const energyValue = armorRune ? ENERGY_RUNES[armorRune.id] : undefined;
    const energyType = energyValue && RUNE_ENERGY_TYPES.includes(state.runicEnergy || '') ? state.runicEnergy : undefined;

    // Damage: one die at prototype, two at advanced, three at paragon; +2 (incredible) / +4 (paragon) damage; magical from incredible
    const dice = atLeast(stage, 'paragon') ? 3 : atLeast(stage, 'advanced') ? 2 : 1;
    const extra = atLeast(stage, 'paragon') ? 4 : atLeast(stage, 'incredible') ? 2 : 0;
    const secondType = state.secondAttackType || 'slashing';
    const fmt = (d: number, die: number, bonus: number) => `${d}d${die}${bonus ? `+${bonus}` : ''}`;
    const attacks: ConstructAttack[] = [
        {
            key: 'slam', name: 'Slam', damage: fmt(dice, 8, modifiers.str + extra), damageType: 'bludgeoning', traits: [],
            attackBonus: modifiers.str + prof(unarmedRank),
        },
        {
            key: 'second', name: secondType === 'piercing' ? 'Spike' : 'Blade', damage: fmt(dice, 6, modifiers.str + extra), damageType: secondType,
            traits: ['agile', 'finesse'], attackBonus: modifiers.dex + prof(unarmedRank),
        },
    ];
    let turret: ConstructStats['turret'];
    // as a wall the construct takes no action but turning back: the turret form cannot be up at the same time
    const wallActive = mods.has('Wall Configuration') && !!state.wallMode;
    if (mods.has('Projectile Launcher')) {
        // Propulsive (Player Core): half the Strength modifier to damage if positive, the full modifier if negative
        const propulsive = modifiers.str > 0 ? Math.floor(modifiers.str / 2) : modifiers.str;
        // Bludgeoning unless piercing was chosen (a stored value of another type is ignored)
        const launcherType = state.launcherDamageType === 'piercing' ? 'piercing' : 'bludgeoning';
        // Turret Configuration (Guns & Gears): «the damage die from its projectile launcher increases to 1d6 and the range increment increases to 60 feet»
        if (mods.has('Turret Configuration')) turret = { active: !!state.turretMode && !wallActive, damage: fmt(dice, 6, propulsive + extra), range: 60 };
        attacks.push({
            key: 'launcher', name: 'Launcher', damage: turret?.active ? turret.damage : fmt(dice, 4, propulsive + extra), damageType: launcherType, traits: ['propulsive'],
            attackBonus: modifiers.dex + prof(unarmedRank), range: turret?.active ? turret.range : 30,
        });
    }

    // Advanced Weaponry: the traits of an initial weapon modification on one unarmed attack
    let advancedWeaponry: ConstructStats['advancedWeaponry'];
    if (mods.has('Advanced Weaponry')) {
        const targets = attacks.map(a => ({ key: a.key, modifications: unarmedModifications(a.key === 'launcher') }));
        const chosen = state.advancedWeaponry;
        const attack = attacks.find(a => a.key === chosen?.attack);
        const modification = targets.find(t => t.key === attack?.key)?.modifications.find(name => name === chosen?.modification);
        const option = modification ? NONLETHAL_CHOICE[modification] : undefined;
        const nonlethal = option ? !!chosen?.nonlethal : undefined;
        if (attack && modification) addModificationTraits(modification, attack.traits, option ? { [option]: !!nonlethal } : {});
        advancedWeaponry = { targets, attack: attack?.key, modification, nonlethal };
    }

    // Runic Keystone: a weapon property rune gives its damage dice to the unarmed attacks
    let runic: ConstructStats['runic'];
    let runeStrikeModifiers: ConstructStats['runeStrikeModifiers'];
    let runeStrikeNotes: ConstructStats['runeStrikeNotes'];
    if (mods.has('Runic Keystone')) {
        const active = !!held?.damage && !!state.runicDamage;
        if (active) for (const a of attacks) a.damage = `${a.damage} + ${held!.damage!.dice} ${held!.damage!.type}`;
        // The rune's persistent damage and its notes: the same as the character's weapons (runePersistent.ts). «A weapon property rune grants whatever properties
        // it would normally grant to a weapon»: the activation that deals one die per weapon die (unholy) too, with the dice of these Strikes
        const persistent = held?.kind === 'weapon' ? runePersistentModifiers([held.rune.id], active ? [held.rune.id] : [], dice) : [];
        if (persistent.length > 0) runeStrikeModifiers = persistent;
        const notes = held?.kind === 'weapon' ? runeOutcomeNotes([held.rune.id], 'construct') : [];
        if (notes.length > 0) runeStrikeNotes = notes;
        runic = { rune: held ? state.runicRune : undefined, active };
    }

    const offBoost = getOffensiveBoostDice(character);
    if (offBoost) for (const a of attacks) a.boost = offBoost;

    const size: ConstructSize = mods.has('Increased Size')
        ? 'large'
        : atLeast(stage, 'advanced') ? (state.size || 'medium') : (state.size === 'small' ? 'small' : 'medium');

    const hp = 10 + (6 + modifiers.con) * level + (mods.has('Durable Construction') ? level : 0);
    const land = mods.has('Accelerated Mobility') ? 40 : 25;
    const antimagic = mods.has('Antimagic Construction') ? { active: !!state.antimagicActive } : undefined;
    const vsSpells = antimagic?.active ? 2 : 0;
    // Turret: Immobilized (Player Core: «You are incapable of movement»). Wall: «it can't take any actions except to use
    // the same activity to transform back», so it cannot move either. The Speeds the construct has stay listed, at 0
    const immobilized = !!turret?.active;
    const moving = (speed: number) => immobilized || wallActive ? 0 : speed;
    const senses = ['precise vision', 'imprecise hearing', 'vague touch'];
    if (mods.has('Sensory Array')) senses.push('low-light vision', 'darkvision', 'imprecise tremorsense 30 ft');

    return {
        stage, level, size, modifiers, hp,
        // as a wall: off-guard (-2 circumstance) and a further -2 status
        ac: 10 + modifiers.dex + prof(armorRank) + vsSpells - (wallActive ? 4 : 0),
        saves: {
            fortitude: modifiers.con + prof(saveRank) + vsSpells + magicBonus,
            reflex: modifiers.dex + prof(saveRank) + vsSpells + magicBonus,
            will: modifiers.wis + prof(saveRank) + vsSpells + magicBonus,
        },
        perception: modifiers.wis + prof(perceptionRank) + runeBonus('Perception'),
        skills,
        speeds: {
            land: moving(land),
            ...(mods.has('Amphibious Construction') ? { swim: moving(25) } : {}),
            // half the land Speed, rounded down to 5 feet
            ...(mods.has('Climbing Limbs') ? { climb: moving(Math.floor(land / 10) * 5) } : {}),
            // a soaring rune adds 10 feet to a fly Speed the construct already has
            ...(mods.has('Flight Chassis') ? { fly: moving(25 + (armorRune?.id === 'soaring' ? SOARING_FLY_BONUS : 0)) } : {}),
        },
        senses,
        modifications: [...mods],
        resistances: [
            ...(mods.has('Resistant Coating') ? [{ type: 'all', value: 5, except: 'adamantine' as const }] : []),
            ...((armorRune && 'resistances' in armorRune && armorRune.resistances) || []),
            ...(energyValue && energyType ? [{ type: energyType, value: energyValue }] : []),
            ...(situationActive && effect?.situation === 'sealed' ? [{ type: 'environmental', value: effect.value }] : []),
        ],
        runeSituation: effect?.situation ? {
            kind: effect.situation, value: effect.value, active: situationActive,
            ...(effect.situation === 'forcedMove' ? { dc: 10 + modifiers.con + prof(saveRank) + effect.value } : {}),
        } : undefined,
        runeEnergy: energyValue ? { type: energyType } : undefined,
        antimagic,
        wall: mods.has('Wall Configuration') ? { active: wallActive } : undefined,
        advancedWeaponry,
        miracle,
        runic,
        runeStrikeModifiers,
        runeStrikeNotes,
        attacks,
        magical: atLeast(stage, 'incredible'),
        turret,
        immobilized,
        immunities: ['bleed', 'death effects', 'disease', 'doomed', 'drained', 'fatigued', 'healing', 'nonlethal attacks', 'paralyzed', 'poison', 'sickened', 'unconscious', 'vitality', 'void'],
    };
}
