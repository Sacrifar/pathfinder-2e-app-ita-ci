/**
 * Barbarian Rage System Utility Functions
 * Handles rage mechanics, duration, effects, and rage-specific feats
 */

import { lookupBySpecialization } from './specializationKeys';
import { getClassById, getConditions, getFeatById } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { deactivateBattleForm, isRageBattleForm } from './battleFormEnd';
import { formTempHpReplaced, reconcileRageTempHp } from './rageTempHp';
import { getAbilityModifier } from './abilityModifier';
import { characterHasEffectiveFeatId } from './featIdMatch';

// ============================================
// RAGE STATES AND DURATION
// ============================================

export interface RageState {
    isActive: boolean;
    temporaryHP: number;
    damageBonus: number;
}

/**
 * Check if character is currently raging
 */
export function isRaging(character: Character): boolean {
    // Rage state lives in activeRage (legacy saves may still carry a 'rage' condition)
    return !!character.activeRage || character.conditions?.some(c => c.id === 'rage') || false;
}

/** Both the class and the dedication grant Rage, even before an instinct is chosen. */
export function hasRageControls(character: Character): boolean {
    return hasClassFeatureOf(character, 'Barbarian') || characterHasEffectiveFeatId(character, 'barbarian-dedication');
}

export type RageInstinct = 'animal' | 'dragon' | 'elemental' | 'fury' | 'giant' | 'spirit' | 'superstition' | 'decay' | 'ligneous' | 'bloodrager';

/**
 * The instinct picked with the Barbarian Dedication («Choose an instinct as you would if you were a barbarian. You have that instinct for all purposes»): the first
 * choice of the feat entry that names an instinct. Null without the feat (or with the pick not made).
 */
export function getDedicationInstinct(character: Pick<Character, 'feats' | 'level' | 'variantRules'>): RageInstinct | null {
    const keys = ['animal', 'dragon', 'elemental', 'fury', 'giant', 'spirit', 'superstition', 'decay', 'ligneous'];
    // getEffectiveFeats: la Dedizione presa sopra il livello attuale non dà l'istinto (invariante del builder)
    for (const f of getEffectiveFeats(character)) {
        if (getFeatById(f.featId)?.id !== 'barbarian-dedication') continue;
        const pick = (f.choices ?? []).map(c => String(c).replace(/^(?:feature:|instinct:)?/, '').replace(/-instinct$/, '')).find(c => keys.includes(c));
        if (pick) return pick as RageInstinct;
    }
    return null;
}

/**
 * Does the sheet have Bestial Rage (the animal instinct's ability: «While raging, you gain your chosen animal's unarmed attack»)? A Barbarian with an animal instinct has it;
 * the Barbarian Dedication gives only the instinct, not its ability, until Instinct Ability («You gain the instinct ability for the instinct you chose for Barbarian Dedication»)
 * is taken at its level.
 */
export function hasBestialRage(character: Pick<Character, 'classId' | 'classSpecializationId' | 'feats' | 'variantRules' | 'level'>): boolean {
    return getRageInstinct(character as Character) === 'animal';
}

/** Dedication grants the choice for prerequisites, Instinct Ability grants its initial benefit.
 * Only the Barbarian's own class view grants specialization and Raging Resistance. */
export function getRageInstinct(character: Character, use: 'choice' | 'ability' | 'class' = 'ability'): RageInstinct | null {
    const barbarian = classViewOf(character, 'Barbarian');
    if (!barbarian) {
        if (use === 'class') return null;
        const choice = getDedicationInstinct(character);
        return choice && (use === 'choice' || characterHasEffectiveFeatId(character, 'instinct-ability')) ? choice : null;
    }
    const keys: RageInstinct[] = ['animal', 'dragon', 'elemental', 'fury', 'giant', 'spirit', 'superstition', 'decay', 'ligneous', 'bloodrager'];
    const table = Object.fromEntries(keys.flatMap(k => [[k, k], [`${k}-instinct`, k]])) as Record<string, RageInstinct>;
    return lookupBySpecialization(barbarian, table) || null;
}

/**
 * Rage damage by instinct as [instinct ability, weapon specialization (7th), greater weapon specialization (15th)]
 * (Player Core 2 and the Foundry AdjustModifier rules on the `rage` slug).
 * `optional`: the higher value only applies while the instinct's choice is used for this Rage
 * (draconic rage, spirit rage, rotting/wooden rage, a larger weapon for giant).
 */
const INSTINCT_RAGE_DAMAGE: Partial<Record<RageInstinct, { values: [number, number, number]; optional?: boolean; empoweredValues?: [number, number, number] }>> = {
    fury: { values: [3, 7, 13] },
    // superstition: the higher value applies against a creature the player saw cast a spell (manual toggle)
    superstition: { values: [3, 7, 13], empoweredValues: [4, 8, 16] },
    elemental: { values: [4, 6, 12] },
    bloodrager: { values: [2, 4, 8] },
    dragon: { values: [4, 8, 16], optional: true },
    spirit: { values: [3, 7, 13], optional: true },
    giant: { values: [6, 10, 18], optional: true },
    decay: { values: [6, 10, 18], optional: true },
    ligneous: { values: [6, 10, 18], optional: true },
};

const byLevel = (values: [number, number, number], level: number) => (level >= 15 ? values[2] : level >= 7 ? values[1] : values[0]);

/** Does this instinct have a per-Rage choice that raises its rage damage (draconic rage, larger weapon…)? */
export function hasOptionalInstinctRage(character: Character): boolean {
    const instinct = getRageInstinct(character);
    if (instinct === 'elemental' && hasElementalEvolution(character)) return true;
    const e = instinct ? INSTINCT_RAGE_DAMAGE[instinct] : undefined;
    return !!e && (!!e.optional || !!e.empoweredValues);
}

/**
 * Rage damage before the agile halving: 2 (Remaster Rage), raised by the instinct
 * and by weapon specialization; optional instinct values need `activeRage.instinctEmpowered`.
 * Animal instinct applies only on the chosen animal's attacks (getRageStrikeDamage).
 * Superstition's 4/8/16 against a creature seen casting a spell is a manual toggle (`instinctEmpowered`).
 */
export function getRageDamageBonus(character?: Character): number {
    if (!character) return 2;
    const base = getRageDamageBonusWithoutGuardsFury(character);
    return isGuardsFuryAdjacent(character) ? Math.max(base, GUARDS_FURY_RAGE_DAMAGE) : base;
}

function getRageDamageBonusWithoutGuardsFury(character: Character): number {
    const instinct = getRageInstinct(character);
    const entry = instinct ? INSTINCT_RAGE_DAMAGE[instinct] : undefined;
    if (!entry || (entry.optional && !character.activeRage?.instinctEmpowered)) return 2;
    const values = entry.empoweredValues && character.activeRage?.instinctEmpowered ? entry.empoweredValues : entry.values;
    if (hasClassFeatureOf(character, 'Barbarian')) return byLevel(values, character.level);
    // Instinct Ability: until the damage type is chosen, keep ordinary Rage.
    if ((instinct === 'elemental' || instinct === 'dragon') && !getRageDamageType(character, '')) return 2;
    return values[0];
}

/** Guard's Fury (Ulfen Guard, Shining Kingdoms): adjacent to the designated ally while raging, Rage damage goes from 2 to 4 (an upgrade: never lowers a higher value) */
export const GUARDS_FURY_TOGGLE = 'guards-fury-adjacent';
const GUARDS_FURY_RAGE_DAMAGE = 4;
/** slug (the apostrophe is kept by the loader) and Foundry `_id` */
const GUARDS_FURY_IDS = new Set(["guard's-fury", 'guards-fury', 'AAhRUP6Uvy8gE1jA']);

export function hasGuardsFury(character: Character): boolean {
    // builder-mode invariant: a feat above the current level stays in the sheet but has no effect
    return getEffectiveFeats(character).some(f => f.level <= character.level && GUARDS_FURY_IDS.has(f.featId));
}

/** Guard's Fury applies: the feat, rage on and the player's "adjacent to the designated ally" toggle (`activeToggles`, switched off with the rage) */
export function isGuardsFuryAdjacent(character: Character): boolean {
    return hasGuardsFury(character) && isRaging(character) && (character.activeToggles ?? []).includes(GUARDS_FURY_TOGGLE);
}

/** How much Guard's Fury adds to the Rage damage when the toggle is on (what the situational panel shows next to the toggle); 0 when the base value is already 4 or more */
export function getGuardsFuryRageIncrease(character: Character): number {
    return Math.max(0, GUARDS_FURY_RAGE_DAMAGE - getRageDamageBonusWithoutGuardsFury(character));
}

/**
 * Rage damage for one Strike: melee only (thrown only with Raging Thrower), halved for agile.
 */
export function getRageStrikeDamage(
    character: Character,
    weapon: { isRanged: boolean; isThrown: boolean; isAgile: boolean; isAnimalAttack?: boolean }
): number {
    if (!isRaging(character)) return 0;
    if (weapon.isRanged) {
        const hasRagingThrower = getEffectiveFeats(character).some(f => f.featId === 'raging-thrower' || f.featId === '5pGMffGKkBTZKvjw');
        if (!(hasRagingThrower && weapon.isThrown)) return 0;
    }
    // Animal Instinct specialization: 5 (12 with greater weapon specialization) on the animal's own attacks
    const animalRage = weapon.isAnimalAttack && getRageInstinct(character, 'class') === 'animal'
        ? (character.level >= 15 ? 12 : character.level >= 7 ? 5 : null) : null;
    const base = animalRage ?? getRageDamageBonus(character);
    return weapon.isAgile ? Math.floor(base / 2) : base;
}

/** Dragon Instincts table: dragon type -> damage type of its breath (draconic rage changes Rage damage to it) */
export const DRAGON_INSTINCT_DAMAGE: Record<string, string> = {
    adamantine: 'bludgeoning', barrage: 'force', bog: 'acid', brine: 'bludgeoning', cinder: 'fire', cloud: 'electricity',
    conspirator: 'poison', coral: 'bludgeoning', crystal: 'piercing', delight: 'spirit', despair: 'sonic', diabolic: 'fire',
    empyreal: 'spirit', executor: 'sonic', forest: 'piercing', fortune: 'force', horned: 'poison', magma: 'fire',
    mirage: 'mental', mocking: 'bludgeoning', oath: 'spirit', omen: 'mental', phase: 'force', requiem: 'spirit',
    resurrection: 'void', rime: 'cold', rune: 'fire', sage: 'mental', sea: 'bludgeoning', sky: 'electricity',
    sovereign: 'mental', stormcrown: 'electricity', time: 'force', umbral: 'void', underworld: 'fire', vizier: 'fire',
    vorpal: 'void', wailing: 'sonic', whisper: 'mental', wish: 'mental',
    black: 'acid', blue: 'electricity', brass: 'fire', bronze: 'electricity', copper: 'acid', gold: 'fire',
    green: 'poison', red: 'fire', silver: 'cold', white: 'cold',
};

/** Elemental Instincts table: element -> damage types you may choose for Rage */
export const ELEMENTAL_INSTINCT_DAMAGE_TYPES: Record<string, string[]> = {
    air: ['electricity', 'slashing'],
    earth: ['bludgeoning', 'piercing'],
    fire: ['fire'],
    metal: ['piercing', 'slashing'],
    water: ['bludgeoning', 'cold'],
    wood: ['bludgeoning', 'piercing'],
};

/** Elemental Evolution (feat): second damage type per element (Foundry ChoiceSet, minus the type already used). */
const ELEMENTAL_EVOLUTION_TYPES: Record<string, string[]> = {
    air: ['cold', 'electricity', 'slashing'],
    earth: ['bludgeoning', 'piercing', 'poison'],
    fire: ['cold'],
    metal: ['electricity', 'piercing', 'slashing'],
    water: ['acid', 'bludgeoning', 'cold'],
    wood: ['bludgeoning', 'piercing', 'poison'],
};

export function hasElementalEvolution(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.level <= character.level && (f.featId === 'elemental-evolution' || getFeatById(f.featId)?.id === 'elemental-evolution'));
}

/** Damage types the Elemental Evolution feat offers for the chosen element and primary type (empty without the element). */
export function getElementalEvolutionOptions(character: Character): string[] {
    const choice = character.barbarianInstinctChoice;
    const element = choice?.elementalElement ?? '';
    const base = ELEMENTAL_INSTINCT_DAMAGE_TYPES[element];
    if (!base) return [];
    const primary = choice?.elementalDamageType && base.includes(choice.elementalDamageType) ? choice.elementalDamageType : (base.length === 1 ? base[0] : undefined);
    // the damage type of the element that was not chosen first is allowed too (air: slashing when electricity was picked)
    const extra = base.filter(t => t !== primary);
    return [...new Set([...(ELEMENTAL_EVOLUTION_TYPES[element] ?? []), ...extra])].filter(t => t !== primary).sort();
}

/**
 * Damage type of the Rage bonus for a Strike. Spirit (spirit rage) -> spirit; Dragon (draconic rage) -> type of the
 * chosen dragon's breath; Elemental (always) -> chosen element damage type. Missing choice or no empowerment: the weapon's type.
 */
export function getRageDamageType(character: Character, weaponDamageType: string): string {
    const instinct = getRageInstinct(character);
    const empowered = !!character.activeRage?.instinctEmpowered;
    const choice = character.barbarianInstinctChoice;
    if (instinct === 'spirit' && empowered) return 'spirit';
    if (instinct === 'decay' && empowered) return 'poison'; // rotting rage
    if (instinct === 'dragon' && empowered) return DRAGON_INSTINCT_DAMAGE[choice?.dragonType ?? ''] ?? weaponDamageType;
    if (instinct === 'elemental') {
        const options = ELEMENTAL_INSTINCT_DAMAGE_TYPES[choice?.elementalElement ?? ''];
        if (!options) return weaponDamageType;
        // Elemental Evolution: the second type chosen for this Rage replaces the normal one
        if (empowered && choice?.elementalEvolution && hasElementalEvolution(character)
            && getElementalEvolutionOptions(character).includes(choice.elementalEvolution)) return choice.elementalEvolution;
        const picked = choice?.elementalDamageType;
        if (picked && options.includes(picked)) return picked;
        return options.length === 1 ? options[0] : weaponDamageType;
    }
    return weaponDamageType;
}

/**
 * Rage flat damage of a type other than the weapon's, for the roll's "+4 fire" note (the roll total already includes it).
 * Empty when the Rage bonus keeps the weapon type or does not apply.
 */
export function getRageStrikeOtherTypeFlat(
    character: Character,
    weapon: { isRanged: boolean; isThrown: boolean; isAgile: boolean },
    weaponDamageType: string
): Array<{ damageType: string; value: number }> {
    const value = getRageStrikeDamage(character, weapon);
    const damageType = getRageDamageType(character, weaponDamageType);
    return value > 0 && damageType !== weaponDamageType ? [{ damageType, value }] : [];
}

/** What the Strike's name carries then, in the two languages (the rune's names, weaponRunes.ts) */
export const GHOST_TOUCH_NAME_SUFFIX = { en: ' (Ghost Touch)', it: ' (Tocco Fantasma)' };

/** Spirit rage gives the weapon the effects of a ghost touch rune (only while spirit rage is chosen) */
export function hasSpiritRageGhostTouch(character: Character): boolean {
    return isRaging(character) && getRageInstinct(character) === 'spirit' && !!character.activeRage?.instinctEmpowered;
}

/** Switch the instinct's optional rage choice for the current Rage (draconic rage, spirit rage, larger weapon…) */
export function setInstinctEmpowered(character: Character, on: boolean): Character {
    if (!character.activeRage) return character;
    return { ...character, activeRage: { ...character.activeRage, instinctEmpowered: on } };
}

/**
 * Temporary Hit Points gained when you Rage: your level plus your Constitution modifier.
 */
export function getRageTempHP(character: Character): number {
    const conMod = getAbilityModifier(character.abilityScores.con);
    return Math.max(0, character.level + conMod);
}

/** The Rage action costs 1 action (Player Core 2); the Foundry data has no feat that changes it. */
export function getRageActionCost(_character?: Character): string {
    return '1 Action';
}

// ============================================
// ACTIVE RAGE TRACKING
// ============================================

/**
 * Get the character's active rage data (if any)
 */
export function getActiveRageData(character: Character): NonNullable<Character['activeRage']> | null {
    return character.activeRage || null;
}

function hasLegacyRageCondition(character: Character): boolean {
    return character.conditions?.some(c => c.id === 'rage') || false;
}

/**
 * Check if character is currently raging (using active rage state)
 */
export function hasActiveRageState(character: Character): boolean {
    return (character.activeRage !== undefined && character.activeRage !== null) || hasLegacyRageCondition(character);
}

/** Rage lasts 1 minute, until unconscious or the encounter ends */
export const RAGE_DURATION_ROUNDS = 10;

/** Quick-Tempered can start before the first turn ticks. An old untimed Rage has no known first turn. */
export function isFirstRageTurn({ activeRage }: Character): boolean {
    return !!activeRage && !activeRage.firstTurnEnded && activeRage.roundsRemaining !== undefined
        && activeRage.roundsRemaining >= RAGE_DURATION_ROUNDS - 1;
}

export function canUseMightyRage(character: Character): boolean {
    if (!isFirstRageTurn(character)) return false;
    const barbarian = classViewOf(character, 'Barbarian');
    const mighty = barbarian?.classId && getClassById(barbarian.classId)?.classFeatures.find(f => f.name === 'Mighty Rage');
    return !!mighty && mighty.level <= character.level;
}

/** Revitalizing Rage (Barbarian, 17th): «you need only to spend at least one full turn not in a Rage» instead of 1 minute */
export function hasRevitalizingRage(character: Character): boolean {
    return hasClassFeatureOf(character, 'Barbarian') && (character.level || 1) >= 17;
}

/** Second Wind (Barbarian, 2nd): «you can choose to gain temporary HP from the Rage even if 1 minute hasn't passed» */
export function hasSecondWind(character: Character): boolean {
    return getEffectiveFeats(character).some(f => getFeatById(f.featId)?.id === 'second-wind');
}

/** The character has one of these conditions, saved by Foundry id or by short name */
function hasAnyCondition(character: Pick<Character, 'conditions'>, ...names: string[]): boolean {
    if (!character.conditions?.length) return false;
    const ids = new Set([...names.map(n => n.toLowerCase()), ...getConditions().filter(c => names.includes(c.name)).map(c => c.id)]);
    return character.conditions.some(c => ids.has(c.id));
}

/** Unconscious, or Dying (which makes you unconscious): the Rage can't go on, nor start */
export function isKnockedOut(character: Pick<Character, 'conditions'>): boolean {
    return hasAnyCondition(character, 'Unconscious', 'Dying');
}

/**
 * Why the Rage can't start now, as a translation key, or null. «Requirements You aren't fatigued or raging» (fatigue only stops
 * the start, not a Rage already on); an unconscious character can't act.
 */
export function getRageBlocker(character: Pick<Character, 'conditions'>): 'barbarian.rageKnockedOut' | 'barbarian.rageFatigued' | null {
    if (isKnockedOut(character)) return 'barbarian.rageKnockedOut';
    return hasAnyCondition(character, 'Fatigued') ? 'barbarian.rageFatigued' : null;
}

/**
 * Rounds without Rage temporary HP after a Rage: 1 minute. Revitalizing Rage wants one full turn out of Rage instead: 2 means «waiting
 * for a turn to start», 1 «a turn has started, its end closes the wait» (turnEffects.ts)
 */
const RAGE_TEMP_HP_LOCK_ROUNDS = 10;
const REVITALIZING_LOCK_ROUNDS = 2;

export function hasSuperstitiousResilience(character: Character): boolean {
    return getRageInstinct(character) === 'superstition';
}

function canHealFromRage(character: Character): boolean {
    const hp = character.hitPoints;
    return !character.rageHealingRounds && hp?.current < hp?.max && hasSuperstitiousResilience(character);
}

/** Player Core p. 410. Only ask when keeping the larger or equal pool would forfeit healing. */
export function canReplaceRageTempHp(character: Character, secondWind = false): boolean {
    if (getRageBlocker(character) || hasActiveRageState(character)) return false;
    if (character.rageTempHpLock && !(secondWind && hasSecondWind(character))) return false;
    const amount = getRageTempHP(character);
    return amount > 0 && character.hitPoints?.temporary >= amount && canHealFromRage(character);
}

/** Within the wait after the previous Rage there are no temporary HP, unless Second Wind is used. */
export function startRaging(character: Character, options: { secondWind?: boolean; replaceTempHp?: boolean } = {}): Character {
    if (getRageBlocker(character)) return character;
    const damageBonus = getRageDamageBonus(character);
    const secondWind = !!character.rageTempHpLock && !!options.secondWind && hasSecondWind(character);
    const tempHP = character.rageTempHpLock && !secondWind ? 0 : getRageTempHP(character);
    const current = character.hitPoints?.temporary || 0;
    const hp = character.hitPoints;
    const takePool = tempHP > current || (!!options.replaceTempHp && canReplaceRageTempHp(character, secondWind));
    const heal = takePool && canHealFromRage(character);

    return {
        ...character,
        rageTempHpLock: undefined,
        ...(heal ? { rageHealingRounds: 100 } : {}),
        // The previous form or effect no longer owns these HP, even when the amount is unchanged.
        ...(takePool ? { ...formTempHpReplaced(character), tempHpFromEffect: undefined } : {}),
        activeRage: {
            damageBonus,
            tempHP,
            tempHpLeft: takePool ? tempHP : 0,
            acPenalty: 0,
            startedAt: new Date().toISOString(),
            // Rage lasts 1 minute (Player Core 2); counted down by turnEffects at the start of each turn
            roundsRemaining: RAGE_DURATION_ROUNDS,
            maxRounds: RAGE_DURATION_ROUNDS,
            ...(secondWind ? { secondWind: true } : {}),
        },
        hitPoints: {
            ...character.hitPoints,
            ...(heal ? { current: Math.min(hp.max, hp.current + tempHP) } : {}),
            temporary: takePool ? tempHP : current,
        },
        updatedAt: new Date().toISOString(),
    };
}

/**
 * Stop raging - deactivates rage state
 */
export function stopRaging(character: Character): Character {
    if (!hasActiveRageState(character)) {
        return character;
    }
    const tracked = reconcileRageTempHp(character);
    // A rage ability's form (Animal Rage, Dragon Transformation) ends with the rage: «they end automatically when you stop raging».
    // The form goes first, taking away the temporary HP it granted; then the rage takes its own
    if (isRageBattleForm(tracked)) return stopRaging(deactivateBattleForm(tracked));

    const { activeRage, ...rest } = tracked;
    // «When you stop raging, you lose any remaining temporary Hit Points from Rage» (Player Core 2): what is left of them, not
    // another source's. A rage saved without `tempHpLeft`: a pool not above the Rage's amount counts as the Rage's
    const currentTemp = tracked.hitPoints?.temporary || 0;
    const rageLeft = activeRage?.tempHpLeft ?? (currentTemp <= (activeRage?.tempHP ?? getRageTempHP(tracked)) ? currentTemp : 0);
    const conditions = (tracked.conditions || []).filter(c => c.id !== 'rage');
    return {
        ...rest,
        // Giant's Stature (including its Huge option) lasts only for this Rage.
        activeToggles: tracked.activeToggles?.filter(t => t !== 'self:effect:giants-stature' && t !== 'self:effect:titans-stature'),
        activeRage: undefined,
        // «…and can't gain temporary Hit Points from using the Rage action again for 1 minute»
        rageTempHpLock: { roundsRemaining: hasRevitalizingRage(tracked) ? REVITALIZING_LOCK_ROUNDS : RAGE_TEMP_HP_LOCK_ROUNDS },
        // Second Wind: «once this Rage ends you become fatigued until you rest for 10 minutes»
        conditions: activeRage?.secondWind ? withFatigued(conditions) : conditions,
        hitPoints: { ...tracked.hitPoints, temporary: Math.max(0, currentTemp - rageLeft) },
        updatedAt: new Date().toISOString(),
    };
}

function withFatigued(conditions: NonNullable<Character['conditions']>): NonNullable<Character['conditions']> {
    const id = getConditions().find(c => c.name === 'Fatigued')?.id ?? 'fatigued';
    return conditions.some(c => c.id === id || c.id === 'fatigued') ? conditions : [...conditions, { id }];
}
