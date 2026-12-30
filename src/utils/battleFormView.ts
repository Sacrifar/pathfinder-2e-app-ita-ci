/**
 * Sheet view of a battle form: the form's statistics worked out against a character WITHOUT touching it. The Forma tab
 * shows this; nothing here writes to the Character (the form never overwrites the character's own numbers).
 *
 * Rules (Player Core, polymorph / battle form; Foundry rule-element/battle-form for the exact comparisons):
 * - AC is replaced by the form's formula (e.g. 16 + level); only status and circumstance bonuses and penalties of the
 *   character apply on top (item bonuses and proficiency are dropped). Animal Shape keeps the character's own AC when higher
 *   (data/featBattleForms.ts `ownAcIfHigher`).
 * - Strikes are the form's only. The character's own unarmed modifier is used when it is HIGHER than the form's
 *   (form >= own keeps the form); that is when Untamed Form gives +2 status to the attack. The form's attack modifier
 *   also takes the character's status/circumstance attack bonuses and penalties.
 * - Athletics/Acrobatics/Stealth: the character's own total is used when higher, unless the form says `ownIfHigher: false`
 *   (Pest Form Athletics -4 always applies); equal or lower takes the form value plus status/circumstance modifiers.
 * - Temporary Hit Points are granted once at activation (the tab shows the granted number next to the current one).
 *
 * Sacred Form with a deity: the picked favored weapon replaces the sacred armament Strike (utils/battleFormSacredWeapon.ts).
 *
 * Extra damage dice (the effect's DamageDice) hang on the Strikes (`extras`): always-on dice join `damage.totalFormula`,
 * persistent and critical-only ones are separate entries, target-dependent ones (off-guard, animal...) are optional switches.
 * The form's damage bonus takes the character's status/circumstance bonuses and penalties like the other special statistics
 * (Player Core 1, Polymorph: "the special statistics can be adjusted only by circumstance bonuses, status bonuses, and penalties").
 * Not applied here (the tab shows them as text): auras, granted actions and the raised shield.
 */

import type { AbilityName, Character, CreatureSize } from '../types/character';
import {
    getBattleFormAtRank, getBattleFormById, NO_SPELL_TRADITION, SPELL_TRADITION_FLAG,
    type BattleFormDef, type BattleFormOwnStrikeRule, type BattleFormSelection, type BattleFormSense, type BattleFormStrike, type BattleFormTypeValue, type ResolvedBattleForm,
} from '../data/battleForms';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getEquippedArmorPenalties } from './inventorArmor';
import { getSacredFormWeaponPick, getSacredWeaponStrikes, SACRED_ARMAMENT_SLUG, type SacredWeaponStrike } from './battleFormSacredWeapon';
import { hasClassFeatureOf } from './classFeatureOf';
import { evaluateFormulaWithCharacter } from './formulaEvaluator';
import { reconcileEffectTempHp } from './tempHpFromEffect';
import { getFistWeapon, getHandwrapsRunes } from './fistStrike';
import { AQUATIC_OFF_GUARD_SOURCE, suppressesFire } from './rangeToggles';
import { getWeaponAttackBonus, getWeaponDamageParts } from './pf2e-math';
import { aquaticAttackTicks } from './aquaticAttack';
import { aquaticRangeFactor, attackRangePenalty, DEFAULT_RANGE_RULES, isHuntingPrey, MAX_RANGE_INCREMENTS } from './weaponRange';
import { calculateSkills, getAC } from './sheetStats';
import { buildSheetFacts, evaluateSheetPredicate, factsForRule, getActiveRules } from './activeRules';
import { itemAlterationDamageType } from './strikePropertyRules';
import { featGrantsFor, innateFormStatistics } from './featBattleFormGrants';
import type { InnateFormStatistics } from '../data/featBattleForms';
import { getSpellcastingStats } from './spellStats';
import { canUseMightyRage, getRageDamageType, getRageStrikeDamage } from './barbarianRage';
import { calculateClassDCWithConditions } from './classProficiency';
import {
    calculateConditionPenalties, combineSelectedBuffs, getACPenaltyParts, getDamagePenaltyParts, getAttackPenaltyParts, getEffectiveConditions, getSkillPenaltyParts,
    type ConditionPenaltyParts,
} from './conditionModifiers';
import { getCharacterSize } from './recalcMovementSenses';
import { hasWindSeeker } from './animistSimpleFeats';
import type { ArmorPenaltyResult } from './armorPenalties';

/** Untamed Form: +2 status bonus to attack when the character's own bonus is used instead of the form's */
const UNTAMED_OWN_ATTACK_BONUS = 2;

const SIZE_BY_FOUNDRY: Record<string, CreatureSize> = {
    tiny: 'tiny', sm: 'small', small: 'small', med: 'medium', medium: 'medium', lg: 'large', large: 'large', huge: 'huge', grg: 'gargantuan', gargantuan: 'gargantuan',
};
const SIZE_ORDER: CreatureSize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];

/** A form ignores the armor's check penalty and Speed reduction (the Foundry default), so the own skill totals are taken without it */
const NO_ARMOR_PENALTY: ArmorPenaltyResult = {
    strengthRequirement: null, strengthMet: true, checkPenalty: 0, speedPenalty: 0, baseCheckPenalty: 0, baseSpeedPenalty: 0, noisy: false, flexible: false,
};

/**
 * Extra damage dice of a Strike (the effect's `DamageDice`):
 * - `always`: part of the damage roll (`damage.totalFormula`);
 * - `persistent`: persistent damage, its own roll;
 * - `critical`: added on a critical hit only, its own roll;
 * - `conditional`: depends on the target (`target` atoms): a switch on the tab adds it to the damage roll;
 * - `recoil`: the user of the form takes the same damage, so the number must be read on its own: its own roll.
 */
export interface BattleFormViewExtra {
    id: string;
    oneShotLabel?: string;
    kind: 'always' | 'persistent' | 'critical' | 'conditional' | 'recoil';
    dice: number;
    die: string;
    /** `2d6` */
    formula: string;
    damageType?: string;
    category?: string;
    target: string[];
}

/**
 * Range of a ranged Strike of the form (the form's own Strike data, never the character's weapon rules). `incrementFt`: a range increment (fire mote 60 ft):
 * -2 per increment beyond the first up to the 6th, `maxFt` = 6 increments. Without `incrementFt` the Strike has only a maximum range (piercing hymn,
 * moonbeam, thorns: «range 90 feet»): no increments and no penalty, `maxFt` is the limit.
 */
export interface BattleFormStrikeRange {
    incrementFt?: number;
    maxFt: number;
}

/** The range penalty of the declared increment (1-6) of a form Strike: 0 at the 1st, -2 more at each further one, null beyond the 6th; 0 when the Strike has no increments */
export function battleFormRangePenalty(range: BattleFormStrikeRange | undefined, increment: number, character?: Character): number | null {
    if (!range || range.incrementFt === undefined) return 0;
    // The same function as the weapon window. Of the character's range rules only Hunt Prey holds (it is a rule of any ranged attack against the prey, not a bonus to the
    // form's statistic): the 2nd increment costs nothing. Far Shot, Masterful Hunter, Legendary Shot… are weapon rules and stay out
    const rules = character && isHuntingPrey(character) ? { ...DEFAULT_RANGE_RULES, ignoreUpTo: 2 } : DEFAULT_RANGE_RULES;
    return attackRangePenalty({ incrementFt: range.incrementFt, rules }, increment);
}

export interface BattleFormViewStrike {
    /** Foundry key of the Strike in the form: claw, jaws, tail... */
    slug: string;
    /** Properties of the Strike the form gives (`silver`: the fire damage counts as silver; `ghost-touch`: as if it had a Ghost Touch rune) */
    properties: string[];
    /** The character's own unarmed attack (Devouring Dark Form's tentacle): their attack bonus and damage, no form number */
    own?: boolean;
    /** Sacred Form: the favored weapon the sacred armament took the form of (`thrown`: its thrown Strike) */
    weapon?: SacredWeaponStrike['weapon'] & { unarmed?: true };
    /** Only a ranged Strike of the form has one (strike.range in the form data) */
    range?: BattleFormStrikeRange;
    label?: string;
    /** The form's own attack modifier (plus the character's status/circumstance modifiers) */
    formBonus: number;
    /** The character's own unarmed attack bonus */
    ownBonus: number;
    /** The character's own bonus is higher and is the one used */
    usesOwn: boolean;
    /** +2 status from Untamed Form (only when the own bonus is used) */
    untamedBonus: number;
    /** The attack bonus to roll (before the multiple attack penalty) */
    attack: number;
    aquaticAttack?: { id: string; delta: number; conditions: string[] };
    /** Dragon Transformation: the Rage's extra damage this Strike adds (already in the damage, halved when agile) */
    rage?: number;
    /** `formula` is the form's own damage; `totalFormula` adds the always-on extra dice (not the persistent, critical or conditional ones) */
    damage: { dice?: number; die?: string; damageType?: string; modifier: number; formula: string; totalFormula: string };
    extras: BattleFormViewExtra[];
    traits: string[];
}

export interface BattleFormViewSkill {
    id: string;
    formMod: number;
    ownMod: number;
    usesOwn: boolean;
    /** The modifier to roll */
    total: number;
}

export interface BattleFormView {
    def: BattleFormDef;
    selection: BattleFormSelection;
    resolved: ResolvedBattleForm;
    ac?: {
        formula: string; /** Formula worked out with the character's level */ base: number; /** Status/circumstance bonuses and penalties of the character */ bonus: number; total: number;
        /** Bonuses of the form that hold only against something: a switch on the tab adds `delta` (what it adds over the character's own bonuses) */
        optional: Array<{ id: string; delta: number; conditions: string[]; join?: 'or' }>;
        /** The character's own AC, when a feat lets it replace a lower form AC (Animal Shape) or always uses it (Animal Rage): then `total` is this number */
        ownAc?: number;
        /** The feat always uses the character's own AC, whatever the form's (Animal Rage) */
        ownAlways?: boolean;
    };
    /** `granted` is what the form gives at activation, `current` the character's temporary Hit Points now; `stacks`: added to the rage's (Dragon Transformation) */
    tempHp?: { granted: number; current: number; stacks?: boolean };
    /** Dragon Transformation: «the Dragon Breath action uses your class DC» and, from 18th level, a status bonus to its damage */
    dragonBreath?: { classDc?: number; damageBonus?: number };
    /** Shape of the Cloud Dragon: the feat's breath, in place of the spell's */
    featBreath?: { feet: number; formula: string; damageType: string; dc: number };
    size?: CreatureSize;
    /** The form is bigger than the character: it needs room or the effect fails */
    needsSpace: boolean;
    traits: string[];
    speeds: Record<string, number>;
    speedToggles: NonNullable<BattleFormDef['toggles']>;
    hinderingPenalty?: number;
    senses: Record<string, BattleFormSense>;
    resistances: BattleFormTypeValue[];
    weaknesses: BattleFormTypeValue[];
    immunities: Array<{ type: string }>;
    skills: BattleFormViewSkill[];
    strikes: BattleFormViewStrike[];
    flags: { /** Devouring Dark Form's tentacle: a morph, not a battle form */ morph: boolean; hasHands: boolean; canCast: boolean; /** Exceptions the form's text writes to «no casting, no speech» */ canSpeak: boolean; castsFormCantrip: boolean; /** Gear is absorbed: no item can be activated */ itemsAbsorbed: boolean; /** A Kineticist cannot use impulses while polymorphed into a battle form */ impulsesBlocked: boolean;
        /** Animal Rage: the character's own statistics, temporary HP and unarmed attacks; the form gives size, Speeds, senses and traits */
        ownStatistics: boolean;
        /** A rage ability (Animal Rage, Dragon Transformation): only while raging, and it ends with the rage */
        rageAbility: boolean };
}

/** Status and circumstance bonuses (any penalty) of the character's buffs for these selectors, stacked by type with the condition penalty */
function typedAddend(character: Character, selectors: string[], condition: ConditionPenaltyParts, skip?: (b: Character['buffs'][number]) => boolean,
    extra: Array<Character['buffs'][number]> = []): number {
    const matching = (character.buffs ?? []).filter(b =>
        !b.condition && !skip?.(b) && selectors.includes(b.selector) && (b.bonus < 0 || b.type === 'status' || b.type === 'circumstance'));
    return combineSelectedBuffs([...matching, ...extra], 0, condition);
}

/** What a switched-on effect gives to EVERY Strike, the ones of a form too */
interface EffectStrikeAlterations { damageType?: string; ghostTouch: boolean }

/**
 * One with the Spirits: «Your Strikes gain the benefits of a ghost touch property rune. Whenever you deal damage with a Strike, you can choose to have that
 * Strike deal spirit damage». Neither is a bonus to a statistic of the form, so the polymorph limit does not stop them. Only the rules of effects:
 * the traits, dice and types the feats and the items give to the character's Strikes stay out of a form.
 */
function effectStrikeAlterations(character: Character): EffectStrikeAlterations {
    const rules = getActiveRules(character, ['ItemAlteration', 'AdjustStrike']).filter(ar => ar.source.kind === 'effect');
    if (rules.length === 0) return { ghostTouch: false };
    const facts = buildSheetFacts(character);
    const holding = rules.filter(ar => ar.rule.predicate === undefined || evaluateSheetPredicate(ar.rule.predicate, factsForRule(facts, ar)) === 'pass');
    const damageType = holding.map(ar => itemAlterationDamageType(ar.rule)).filter(Boolean).pop();
    return {
        ...(damageType ? { damageType } : {}),
        ghostTouch: holding.some(ar => ar.rule.key === 'AdjustStrike' && ar.rule.property === 'property-runes' && ar.rule.value === 'ghost-touch' && ar.rule.definition === undefined),
    };
}

const withGhostTouch = (properties: string[], alterations: EffectStrikeAlterations): string[] =>
    alterations.ghostTouch && !properties.includes('ghost-touch') ? [...properties, 'ghost-touch'] : properties;

/** The Strike of a morph (Devouring Dark Form): the character's own unarmed attack, with the die, damage type and traits the effect gives it */
function ownStrikeOf(character: Character, rule: BattleFormOwnStrikeRule, alterations: EffectStrikeAlterations): BattleFormViewStrike {
    const damageType = alterations.damageType ?? rule.damageType;
    const weapon: LoadedWeapon = {
        ...getFistWeapon(character), id: `battle-form-${rule.slug}`, name: rule.slug,
        damage: `${rule.dice}${rule.die}`, damageType, traits: rule.traits,
    };
    const runes = getHandwrapsRunes(character);
    const attack = getWeaponAttackBonus(character, weapon, { runes });
    const parts = getWeaponDamageParts(character, weapon, false, { runes });
    const dice = parts?.diceCount ?? rule.dice;
    const die = parts ? `d${parts.die}` : rule.die;
    const modifier = parts?.fixed ?? 0;
    const formula = damageFormula({ dice, die, modifier });
    return {
        slug: rule.slug,
        ...(rule.label ? { label: rule.label } : {}),
        own: true,
        formBonus: attack, ownBonus: attack, usesOwn: false, untamedBonus: 0, attack,
        damage: { dice, die, damageType, modifier, formula, totalFormula: formula },
        extras: [], traits: rule.traits, properties: withGhostTouch([], alterations),
    };
}

/** The barbarian's class DC (key attribute Strength), with the condition penalties, as the sheet shows it */
function barbarianClassDc(character: Character): number | undefined {
    return calculateClassDCWithConditions(character, ['str'])?.value;
}

function damageFormula(damage: { dice?: number; die?: string; modifier?: number } | undefined): string {
    const modifier = damage?.modifier ?? 0;
    const dice = damage?.dice && damage.die ? `${damage.dice}${damage.die}` : '';
    if (!dice) return String(modifier);
    return modifier === 0 ? dice : `${dice}${modifier > 0 ? '+' : ''}${modifier}`;
}

/** The spell's form with the Strikes a feat writes (innateFormStatistics): dice and types change, the numbers of the rank stay */
function withFeatStatistics(form: ResolvedBattleForm, stats: InnateFormStatistics): ResolvedBattleForm {
    const strikes = { ...form.strikes };
    for (const [slug, strike] of Object.entries(stats.strikes)) {
        const base = strikes[slug] ?? strikes[strike.like ?? ''];
        if (base) strikes[slug] = { ...base, damage: { ...base.damage, dice: strike.dice, die: strike.die, damageType: strike.damageType } };
    }
    return {
        ...form,
        strikes,
        damageDice: [
            ...form.damageDice.filter(d => !d.strikes?.some(s => stats.damageDice[s])),
            ...Object.entries(stats.damageDice).map(([strike, d]) => ({ strikes: [strike], ...d, critical: false, target: [] })),
        ],
    };
}

/** The feat's breath at this rank; the save DC is the innate spell's (arcane, with the character's conditions) */
function featBreathOf(character: Character, { breath }: InnateFormStatistics, rank: number): NonNullable<BattleFormView['featBreath']> {
    const { minRank, dice, die } = breath.heightened;
    return {
        feet: breath.feet,
        formula: `${breath.dice}${breath.die}${rank >= minRank ? `+${dice}${die}` : ''}`,
        damageType: breath.damageType,
        dc: getSpellcastingStats(character, { kind: 'innate', tradition: 'arcane' }).spellDC,
    };
}

export function computeBattleFormView(character: Character, selection: BattleFormSelection): BattleFormView | undefined {
    const def = getBattleFormById(selection.formId);
    if (!def) return undefined;
    const picks: Record<string, string> = { ...(selection.choices ?? {}) };
    // The Druid's Untamed Form is a primal spell: its tradition needs no pick (an explicit tradition pick still wins)
    if (selection.source === 'untamed-form' && def.choices.some(c => c.flag === SPELL_TRADITION_FLAG)
        && (!picks[SPELL_TRADITION_FLAG] || picks[SPELL_TRADITION_FLAG] === NO_SPELL_TRADITION)) picks[SPELL_TRADITION_FLAG] = 'primal';
    // Shape of the Cloud Dragon: the feat's own Strikes and breath in place of the spell's
    const featStatistics = innateFormStatistics(character, def, selection, picks);
    const spellForm = getBattleFormAtRank(def, selection.rank, picks);
    const resolved = featStatistics ? withFeatStatistics(spellForm, featStatistics) : spellForm;
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    // The feat grants that give this form (data/featBattleForms.ts): Animal Shape's AC, Animal Rage's own statistics
    const grants = selection.source === 'feat' ? featGrantsFor(character, def, selection.rank, selection.grantedBy) : [];
    const ownStatistics = grants.some(g => g.ownStatistics);
    // Dragon Transformation: own AC and attack modifier, the Rage's extra damage, and the 18th-level upgrade
    const ownAttackAlways = grants.some(g => g.ownAttack);
    const rageDamage = grants.some(g => g.rageDamage);
    const upgrade = grants.map(g => g.upgrade).find(u => !!u && (character.level ?? 1) >= u.minLevel);

    let ac: BattleFormView['ac'];
    if (penalties.fixedAC !== undefined) {
        const fixed = penalties.fixedAC;
        ac = { formula: String(fixed), base: fixed, bonus: 0, total: fixed, optional: [] };
    } else if (resolved.ac) {
        const base = Number(evaluateFormulaWithCharacter(resolved.ac.formula, character));
        // Aquatic Combat's Off-Guard (-2 AC, rangeToggles.ts) is for a creature with no swim Speed: a form that swims does not take it, whatever the character's own Speeds
        const formSwims = (resolved.speeds.swim ?? 0) > 0;
        const skip = formSwims ? ((b: Character['buffs'][number]) => b.source === AQUATIC_OFF_GUARD_SOURCE) : undefined;
        const bonus = typedAddend(character, ['ac'], getACPenaltyParts(penalties), skip);
        const optional = resolved.rollModifiers.filter(m => m.selectors.includes('ac')).map((m, i) => {
            const extra = { id: `battle-form-ac-${i}`, name: def.name, bonus: m.bonus, type: m.bonusType, selector: 'ac' } as Character['buffs'][number];
            return {
                id: `ac-${i}`, delta: typedAddend(character, ['ac'], getACPenaltyParts(penalties), skip, [extra]) - bonus,
                conditions: m.conditions, ...(m.join ? { join: m.join } : {}),
            };
        });
        ac = { formula: resolved.ac.formula, base, bonus, total: base + bonus, optional };
        // Animal Shape: «can use your humanoid form's AC if it's higher than what the animal form grants». Both totals carry the same condition
        // penalties; the form's bonuses that hold only against something are the form's, so they go with it
        if (ownStatistics || grants.some(g => g.ownAc)) {
            // Animal Rage, Dragon Transformation: the character's own AC, whatever the form's
            const own = getAC(character, penalties);
            ac = { ...ac, total: own, optional: [], ownAc: own, ownAlways: true };
        } else if (grants.some(g => g.ownAcIfHigher)) {
            const own = getAC(character, penalties);
            if (own > ac.total) ac = { ...ac, total: own, optional: [], ownAc: own };
        }
    }

    // Apply the same status bonus to either candidate, using the normal stacking rules.
    const wind = (def.forestShape ?? def.family) === 'Aerial Form' && resolved.skills.acrobatics && hasWindSeeker(character);
    const skillActor = wind ? { ...character, buffs: [...(character.buffs ?? []), {
        id: 'wind-seeker', name: 'Wind Seeker', type: 'status', selector: 'skill-acrobatics', bonus: 1,
    } as Character['buffs'][number]] } : character;
    const ownSkills = calculateSkills(skillActor, penalties, NO_ARMOR_PENALTY);
    // Animal Rage: the character's own skills (the sheet's), nothing from the form
    const skills: BattleFormViewSkill[] = Object.entries(ownStatistics ? {} : resolved.skills).map(([id, skill]) => {
        const own = ownSkills.find(s => s.id === id);
        const ownMod = own?.modifier ?? 0;
        // Foundry: the own modifier wins only when strictly higher (and the form allows it); then the form value takes status/circumstance modifiers
        const usesOwn = ownMod > skill.modifier && skill.ownIfHigher !== false;
        const addend = typedAddend(skillActor, [`skill-${id}`, 'skill-*', 'skill-check'], getSkillPenaltyParts(own?.ability ?? 'str', penalties));
        return { id, formMod: skill.modifier, ownMod, usesOwn, total: usesOwn ? ownMod : skill.modifier + addend };
    });

    // The character's own Fist takes the potency rune of the invested Handwraps of Mighty Blows (like the weapon row on the sheet)
    const ownAttack = getWeaponAttackBonus(character, getFistWeapon(character), { runes: getHandwrapsRunes(character) });
    const bestOwnStatus = Math.max(0, ...(character.buffs ?? []).filter(b => !b.condition && b.type === 'status' && b.bonus > 0
        && ['strike-attack', 'attack', 'unarmed-attack'].includes(b.selector)).map(b => b.bonus));
    const untamed = selection.source === 'untamed-form' && def.family !== 'Pest Form';
    const listedSize = resolved.size ? SIZE_BY_FOUNDRY[resolved.size] : undefined;
    const ownSize = getCharacterSize(character);
    // Sacred Form: «of the same size as you»; the 8th rank makes the form Large (with more reach) only «if you're Medium or smaller»
    const sacredForm = def.family === 'Sacred Form';
    const enlarged = sacredForm && listedSize === 'large' && SIZE_ORDER.indexOf(ownSize) <= SIZE_ORDER.indexOf('medium');
    const size = !sacredForm || enlarged ? listedSize : ownSize;

    // Sacred Form: the picked favored weapon takes the place of the sacred armament (one Strike, or two for a weapon that can be thrown)
    const sacredPick = sacredForm ? getSacredFormWeaponPick(character) : undefined;
    // Animal Rage: the character's own unarmed attacks (Bestial Rage, in the Weapons panel), none of the form's
    const strikeEntries: Array<{ slug: string; strike: BattleFormStrike; sacred?: SacredWeaponStrike }> = Object.entries(ownStatistics ? {} : resolved.strikes).flatMap(([slug, strike]) => {
        if (sacredPick && slug === SACRED_ARMAMENT_SLUG) {
            return getSacredWeaponStrikes(character, sacredPick, strike, selection.rank, enlarged).map(sacred => ({ slug: sacred.slug, strike: sacred.strike, sacred }));
        }
        // The reach the 8th rank writes on the sacred armament belongs to the enlarged form only
        return [{ slug, strike: sacredForm && !enlarged && strike.traits ? { ...strike, traits: strike.traits.filter(t => t !== 'reach') } : strike }];
    });
    const alterations = effectStrikeAlterations(character);
    const properties = withGhostTouch(resolved.strikeProperties, alterations);
    const strikes: BattleFormViewStrike[] = strikeEntries.map(({ slug, strike, sacred }) => {
        // Enfeebled (status penalty to Strength-based rolls and damage) joins the status pool only on a Strength-based Strike: melee,
        // thrown or propulsive (same rule as a weapon, weaponDamageUsesStrength); a plain ranged one (fire-mote, piercing-hymn, web) is not
        const usesStrength = sacred?.usesStrength ?? (!strike.range || (strike.traits ?? []).some(t => /^(thrown|propulsive)/.test(t)));
        const attackAbility: AbilityName = sacred?.attackAbility ?? (['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).find(a => a === strike.ability) ?? (usesStrength ? 'str' : 'dex');
        const attackAddend = typedAddend(character, sacred?.attackSelectors ?? ['strike-attack', 'attack', 'unarmed-attack'], getAttackPenaltyParts(penalties, attackAbility));
        // The favored weapon's own modifier replaces the unarmed one («your attack modifier with this favored weapon»)
        const ownBonus = sacred?.ownAttack ?? ownAttack;
        // The effect's extra dice and flat damage name the form's Strike (the thrown Strike of the favored weapon is the same sacred armament)
        const formSlug = sacred ? SACRED_ARMAMENT_SLUG : slug;
        // Strike damage buffs: `strike-damage` (United Assault) and plain `damage`; a form's attacks are Strikes
        const damageAddend = typedAddend(character, ['strike-damage', 'damage'], getDamagePenaltyParts(penalties, usesStrength));
        const formBonus = (strike.modifier ?? 0) + attackAddend;
        // Foundry: form >= own keeps the form; the own bonus is used only when strictly higher (and the strike allows it).
        // Dragon Transformation: «you use your own … attack modifier», whatever the form's
        const usesOwn = ownAttackAlways || (formBonus < ownBonus && strike.ownIfHigher !== false);
        // The +2 status competes with the character's own status bonuses to attack: only the difference is added
        const untamedBonus = usesOwn && untamed ? Math.max(0, UNTAMED_OWN_ATTACK_BONUS - bestOwnStatus) : 0;
        // The damage bonus is a special statistic of the form too: status/circumstance bonuses and penalties of the character adjust it
        // (highest bonus and worst penalty per type, nothing else)
        // A Strike with no dice at all (Insect Form web) does no damage: nothing to adjust, no damage made of a modifier alone
        const hasDice = !!strike.damage?.dice && strike.damage.dice > 0;
        // Dragon Transformation at 18th level: «your damage bonus with dragon Strikes increases to +12»
        const formModifier = hasDice && upgrade?.strikeDamageModifier !== undefined ? upgrade.strikeDamageModifier : strike.damage?.modifier ?? 0;
        // Dragon Transformation: «you apply your extra damage from Rage» (melee only, halved on an agile Strike; its own type when the Rage changes it)
        // One with the Spirits switched on: the Strike's own damage turns spirit; the extra dice with a type of their own keep it (as on a weapon Strike)
        const strikeType = (hasDice ? alterations.damageType : undefined) ?? strike.damage?.damageType ?? '';
        const rage = rageDamage && hasDice
            ? getRageStrikeDamage(character, { isRanged: !!strike.range, isThrown: false, isAgile: (strike.traits ?? []).includes('agile') })
            : 0;
        const rageType = rage > 0 ? getRageDamageType(character, strikeType) : strikeType;
        const modifier = formModifier + (hasDice ? damageAddend : 0) + (rageType === strikeType ? rage : 0);
        const extras: BattleFormViewExtra[] = resolved.damageDice
            .filter(d => !d.strikes || d.strikes.includes(formSlug))
            .map((d, i) => {
                // Bleed is persistent damage also where the form's rule has no category (Barbazu, Piscodaemon: «1d6 persistent bleed»; Triceratops on a critical hit)
                const category = d.category ?? (d.damageType === 'bleed' ? 'persistent' : undefined);
                return {
                    id: `${slug}-${i}`,
                    kind: d.recoil ? 'recoil' : d.critical ? 'critical' : category === 'persistent' ? 'persistent' : d.target.length > 0 ? 'conditional' : 'always',
                    dice: d.dice,
                    die: d.die,
                    formula: `${d.dice}${d.die}`,
                    ...(d.damageType ? { damageType: d.damageType } : {}),
                    ...(category ? { category } : {}),
                    target: d.target,
                };
            });
        // Flat extra damage (a number, no dice): persistent damage is its own roll, the rest joins the damage roll
        resolved.flatDamage.filter(f => f.strike === formSlug).forEach((f, i) => extras.push({
            id: `${slug}-flat-${i}`,
            kind: f.category === 'persistent' ? 'persistent' : 'always',
            dice: 0, die: '', formula: String(f.value),
            ...(f.damageType ? { damageType: f.damageType } : {}),
            ...(f.category ? { category: f.category } : {}),
            target: [],
        }));
        // The Rage's damage of another type (draconic rage: the breath's type) is its own addend of the damage roll
        if (rage > 0 && rageType !== strikeType) {
            extras.push({ id: `${slug}-rage`, kind: 'always', dice: 0, die: '', formula: String(rage), damageType: rageType, target: [] });
        }
        if (rage > 0 && canUseMightyRage(character)) {
            extras.push({ id: `${slug}-mighty-rage`, kind: 'conditional', dice: 0, die: '', formula: String(rage),
                damageType: rageType, target: [], oneShotLabel: 'barbarian.mightyStrike' });
        }
        const baseFormula = damageFormula({ ...strike.damage, modifier });
        const rangeData = strike.range;
        const rangeFactor = rangeData?.increment ? aquaticRangeFactor(character) : 1;
        const range: BattleFormStrikeRange | undefined = rangeData && (rangeData.increment || rangeData.max)
            ? rangeData.increment
                ? { incrementFt: rangeData.increment * rangeFactor, maxFt: (rangeData.max ?? rangeData.increment * MAX_RANGE_INCREMENTS) * rangeFactor }
                : { maxFt: rangeData.max! }
            : undefined;
        return {
            slug,
            ...(range ? { range } : {}),
            ...(strike.label ? { label: strike.label } : {}),
            ...(sacred ? { weapon: { ...sacred.weapon, ...(sacred.unarmed ? { unarmed: true as const } : {}) } } : {}),
            formBonus,
            ownBonus,
            usesOwn,
            untamedBonus,
            attack: usesOwn ? ownBonus + untamedBonus : formBonus,
            ...(rage > 0 ? { rage } : {}),
            damage: {
                ...(strike.damage?.dice !== undefined ? { dice: strike.damage.dice } : {}),
                ...(strike.damage?.die ? { die: strike.damage.die } : {}),
                ...(strikeType ? { damageType: strikeType } : {}),
                modifier,
                formula: baseFormula,
                totalFormula: [baseFormula, ...extras.filter(e => e.kind === 'always').map(e => e.formula)].join('+'),
            },
            extras,
            traits: strike.traits ?? [],
            properties,
        };
    });
    // A morph's attack is the character's own: `resolved.strikes` lists it too (its attack is never replaced by a form number)
    for (const rule of resolved.ownStrikes) {
        strikes.push(ownStrikeOf(character, rule, alterations));
        resolved.strikes[rule.slug] = { traits: rule.traits, ownIfHigher: false };
    }

    // A choice per Strike, using the same exclusions as an ordinary attack.
    // Only the difference from an existing circumstance penalty is applied.
    for (const strike of strikes) {
        const unarmed = !strike.weapon || !!strike.weapon.unarmed;
        const [tick] = aquaticAttackTicks(character, strike.damage.damageType, undefined, unarmed ? 'unarmed' : 'weapon', !!strike.range);
        if (!tick) continue;
        const selectors = unarmed ? ['strike-attack', 'attack', 'unarmed-attack'] : ['strike-attack', 'attack'];
        const condition = getAttackPenaltyParts(penalties);
        const extra = { id: tick.id, name: tick.name, bonus: tick.bonus, type: tick.bonusType, selector: 'attack' } as Character['buffs'][number];
        const delta = typedAddend(character, selectors, condition, undefined, [extra]) - typedAddend(character, selectors, condition);
        if (delta) strike.aquaticAttack = { id: `${tick.id}:${strike.slug}`, delta, conditions: tick.conditions };
    }

    // Form Strikes bypass weapon damage. Filter the finished view (including
    // morphs), without changing the form data used after surfacing.
    if (suppressesFire(character)) {
        for (const strike of strikes) {
            const fireBase = strike.damage.damageType === 'fire';
            const rageExtra = strike.extras.find(e => e.id === `${strike.slug}-rage`);
            if (rageExtra ? rageExtra.damageType === 'fire' : fireBase) delete strike.rage;
            strike.extras = strike.extras.filter(e => e.damageType !== 'fire');
            if (fireBase) strike.damage = { modifier: 0, formula: '0', totalFormula: '0' };
            strike.damage.totalFormula = [strike.damage.formula, ...strike.extras.filter(e => e.kind === 'always').map(e => e.formula)].join('+');
        }
    }

    // Battle forms ignore the armor's Speed reduction, but Hindering is a separate
    // penalty to all Speeds, including those switched on after transforming.
    const hinderingPenalty = getEquippedArmorPenalties(character).hinderingPenalty;
    const adjusted = (base: Record<string, number>) => hinderingPenalty
        ? Object.fromEntries(Object.entries(base).map(([type, feet]) => [type, Math.max(Math.min(feet, 5), feet + hinderingPenalty)]))
        : base;
    const speeds = { ...resolved.speeds };
    // Dragon Transformation at 18th level: «a +20-foot status bonus to your fly Speed»
    if (upgrade?.flySpeedBonus && speeds.fly !== undefined) speeds.fly += upgrade.flySpeedBonus;

    return {
        def,
        selection,
        resolved,
        ...(ac ? { ac } : {}),
        ...(resolved.tempHp !== undefined && !ownStatistics
            ? { tempHp: { granted: resolved.tempHp, current: character.hitPoints?.temporary ?? 0, ...(grants.some(g => g.stackTempHp) && !reconcileEffectTempHp(character).tempHpFromEffect ? { stacks: true } : {}) } }
            : {}),
        ...(grants.some(g => g.breathClassDc) ? {
            dragonBreath: {
                ...(barbarianClassDc(character) !== undefined ? { classDc: barbarianClassDc(character) } : {}),
                ...(upgrade?.breathDamageBonus ? { damageBonus: upgrade.breathDamageBonus } : {}),
            },
        } : {}),
        ...(featStatistics ? { featBreath: featBreathOf(character, featStatistics, selection.rank) } : {}),
        ...(size ? { size } : {}),
        needsSpace: !!size && SIZE_ORDER.indexOf(size) > SIZE_ORDER.indexOf(ownSize),
        traits: resolved.traits,
        speeds: adjusted(speeds),
        speedToggles: (def.toggles ?? []).map(t => ({ ...t, speeds: adjusted(t.speeds) })),
        hinderingPenalty,
        senses: resolved.senses,
        resistances: resolved.resistances,
        weaknesses: resolved.weaknesses,
        immunities: resolved.immunities,
        skills,
        strikes,
        flags: {
            morph: resolved.morph,
            hasHands: resolved.hasHands,
            // A morph is not a battle form: spells stay castable and the gear is not absorbed
            canCast: resolved.canCast || resolved.morph,
            // Texts that note an exception to «prevents you from casting spells, speaking»: Plant Form's arboreal («You can speak in this form, but
            // you still can't Cast a Spell») and Rampaging Form («You can cast ignition from the fiery body effect even though you're in a battle form»)
            canSpeak: def.name === 'Plant Form (Arboreal)',
            castsFormCantrip: def.family === 'Rampaging Form',
            itemsAbsorbed: !resolved.morph,
            impulsesBlocked: !resolved.morph && hasClassFeatureOf(character, 'Kineticist'),
            ownStatistics,
            rageAbility: grants.some(g => g.requiresRage),
        },
    };
}
