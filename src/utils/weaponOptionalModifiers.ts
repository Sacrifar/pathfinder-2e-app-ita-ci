/**
 * Optional (one-roll) modifiers of a weapon Strike: shared by the weapon card and the dice dialog,
 * so the ticks on the sheet and the ones in the dialog are the same modifiers (same ids, same armed store).
 */

import type { Character } from '../types/character';
import { countStrikeRuleDice, hasNoDirectDamage } from './strikeRuleDice';
import { DAMAGE_TYPE_IT_MAP, persistentDamageIt } from '../data/damageTypes';
import type { WeaponCustomization, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getWeapons } from '../data/pf2e-loader';
import type { OptionalRollModifier } from './situationalEffects';
import { listOptionalRollModifiers, weaponDegreeRulesFor } from './situationalEffects';
import { crackShotApplies } from './crossbowCrackShot';
import { addPersistentBonus, getPersistentDamageBonus } from './persistentDamageBonus';
import type { DegreeAdjustmentRule } from './degreeOfSuccess';
import { filterOptionalModifiers, scopedModifierId } from './optionalRollStore';
import { customStrikeBase, isRangedWeapon, getStrikingDice, getStrikingGrade, getABPBonuses, getWeaponAbilityDamageParts } from './pf2e-math';
import { getStrikeTraits } from './championSanctification';
import { activeRunesOf } from './conditionalDamage';
import { dealtByWeapon, runePersistentModifiers } from './runePersistent';
import { getStratagemStrikeModifiers } from './investigatorDeviseStratagem';
import { getDebilitatingStrikeModifiers } from './rogueDebilitations';
import { viewForClass } from './classFeatureOf';
import { getPoisonWeaponModifiers } from './rogueDailyResources';
import { getRogueManualStrikeModifiers } from './rogueManualTicks';
import { getSneakAttackStrikeModifiers, getRogueCriticalSpecializationModifiers } from './rogueSneakAttack';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from './classFeatureStrikes';
import { getEnchantingShotModifiers } from './eldritchArcherFeats';
import { getEldritchShotStrikeModifiers } from './eldritchShotStrike';
import { getMonsterHunterModifiers } from './rangerWeaponEffects';
import { aquaticAttackTicks } from './aquaticAttack';
import { getRangeIncrementTicks } from './weaponRange';
import { suppressesFire } from './rangeToggles';
import { getShatteringSpellstrikeModifiers, getSurfaceTensionModifiers } from './magusFeatEffects';
import { getBombOwnModifiers } from './bombOwnDamage';
import { getBespellStrikesModifiers } from './bespellStrikes';
import { getCourageousAnthemModifiers } from './bardComposition';
import { getBlazingMutagenModifiers } from './mutagenRules';
import { getSpellstrikeStrikeModifiers } from './magusSpellstrikeStrike';
import { getSwashbucklerStrikeModifiers } from './swashbucklerStrike';
import { getFighterStrikeModifiers } from './fighterStrikeModifiers';
import { getChampionCriticalDiceModifiers } from './championFeatEffects';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { filterConditionsForWeapon, type PredicateWeapon } from './weaponPredicateFilter';
import { getWeaponOwnAttackModifiers, getWeaponOwnRuleModifiers } from './weaponOwnRules';
import { getLoadedAmmoAttackModifiers, getLoadedAmmoDamageModifiers } from './loadedAmmo';
import { getWeaponEffectModifiers } from './weaponChoiceEffects';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { gunslingerStrikeModifiers } from './gunslingerStrikeModifiers';
import { proficiencyOverrideIndex, weaponFilterTraits } from './weaponCustomOptions';
import { weaponTraitsMatch } from './conditionModifiers';
import { getEffectiveToggles } from './situationalToggles';
import { getItemSelections, camelFlag } from './itemRuleChoices';
import { activeEquipment } from './grantedItemsActive';
import { getStrikeActionTicks } from './strikeActionTicks';
import { attachOutcomeNotes } from './strikeOutcomeNotes';
import { getStrikeOutcomeNoteTicks } from './strikeOutcomeTicks';
import { getWeaponTraitTicks } from './weaponTraitTicks';
import { getCompanionSupportModifiers } from './companionSupport';
import { getGripWeaponDamage } from './weaponCalculations';
import { resolveWeaponFormula } from './weaponFormula';
import { fatalDieOf } from './diceFormula';
import { evaluateRuleNumber } from './ruleValues';
import { foundrySlug, getActiveRules } from './activeRules';

const DAMAGE_TYPE_IT = DAMAGE_TYPE_IT_MAP;

/**
 * A persistent damage rule of the Strike as a reminder: `critical` keeps it to critical hits, the number is in the text, the roll total does not change
 * (same shape as the Monk's persistent reminders, monkStrikeAlterations.ts).
 */
function persistentReminder(m: OptionalRollModifier, amount: string, multiplies: boolean, type: string): OptionalRollModifier {
    const { damageType: _type, persistent: _persistent, persistentDice: _dice, ...rest } = m;
    // Persistent damage doubles on a critical hit like normal damage (Player Core, «Doubling and Halving Damage»: the damage is rolled once and the total multiplied); one that is
    // «only on a critical hit» (Fang Sharpener, Drake Rifle) is already its critical effect: no doubling
    return {
        ...rest, bonus: 0,
        degreeNote: `+${amount} persistent ${type} damage${m.critical ? ' on a critical hit' : ''}${multiplies ? ' (×2 on a critical hit, ×3 with Triple)' : ''}, taken at the end of the target's turns: not part of this roll's total`,
        degreeNoteIt: `+${persistentDamageIt(amount, [type])}${m.critical ? ' con un colpo critico' : ''}${multiplies ? ' (×2 con un colpo critico, ×3 con il Triplo)' : ''}, ${amount === '1' ? 'subito a fine turno del bersaglio: non fa' : 'subiti a fine turno del bersaglio: non fanno'} parte del totale di questo tiro`,
    };
}

/**
 * Every persistent piece (flat per weapon die, persistent dice) of one source on one weapon becomes ONE reminder with the sum
 * («1d4 + one per weapon die» of the Drake Rifle: «+1d4+2 persistent fire damage»), of the damage type of the piece or, when it names none, of the weapon.
 * The roll total never changes.
 */
export function mergePersistentReminders(mods: OptionalRollModifier[], weaponDamageType: string): OptionalRollModifier[] {
    // One roll per damage type: persistent fire and persistent bleed of one weapon (Golden Blade of Mzali) are two kinds of damage, never summed
    const keyOf = (m: OptionalRollModifier) => `${m.source}|${m.name}|${m.critical}|${m.damageType ?? weaponDamageType}`;
    const groups = new Map<string, OptionalRollModifier[]>();
    for (const m of mods) {
        if (!m.persistent) continue;
        const key = keyOf(m);
        groups.set(key, [...(groups.get(key) ?? []), m]);
    }
    const emitted = new Set<string>();
    return mods.flatMap((m): OptionalRollModifier[] => {
        if (!m.persistent) return [m];
        const key = keyOf(m);
        if (emitted.has(key)) return [];
        emitted.add(key);
        const pieces = groups.get(key)!;
        const flat = pieces.reduce((sum, p) => sum + (p.bonus || 0), 0);
        const dice = pieces.map(p => p.persistentDice).filter((d): d is string => !!d);
        const amount = [...dice, ...(flat ? [String(flat)] : [])].join('+');
        const type = pieces.find(p => p.damageType)?.damageType ?? weaponDamageType;
        // Applies on every hit (no `critical` flag): the critical hit doubles it. «Only on a critical hit» / «only when not critical», or damage that is not the Strike's: as written
        const everyHit = pieces[0].critical === undefined && !pieces[0].notFromStrike;
        const reminder = persistentReminder(pieces[0], amount, everyHit, type);
        // The roll of its own (PersistentStrikeButtons): the amount; on a critical hit the dice are rolled ONCE and the total multiplied (×2, ×3 with Triple: Player Core, «Doubling
        // and Halving Damage»; the same plan as the Strike's damage) when the damage applies on every hit; «only on a critical hit» is that critical effect already, rolled as written
        if (!amount) return [reminder];
        return [{ ...reminder, persistentRoll: { base: amount, multiplies: everyHit, damageType: type, criticalOnly: pieces[0].critical === true, nonCriticalOnly: pieces[0].critical === false } }];
    });
}

/**
 * The splash pieces of one source on one weapon (dice `1d4`, flat `10`) become ONE roll of its own («Splash damage», lotto H7): splash damage hits the creatures around the target and is added
 * to the initial damage, but it is never multiplied on a critical hit (Player Core, «Splash Trait»: «You don't multiply splash damage on a critical hit»; the Acid Flask: «the splash damage is still 1»).
 * A piece `critical: true` is a splash that takes the place of the extra damage of a critical hit (Tidal Crossbow): offered as written, «only on a critical hit». The roll total never changes.
 */
export function mergeSplashRolls(mods: OptionalRollModifier[], weaponDamageType: string): OptionalRollModifier[] {
    const keyOf = (m: OptionalRollModifier) => `${m.source}|${m.name}|${m.critical}`;
    const groups = new Map<string, OptionalRollModifier[]>();
    for (const m of mods) if (m.splash) groups.set(keyOf(m), [...(groups.get(keyOf(m)) ?? []), m]);
    const emitted = new Set<string>();
    return mods.flatMap((m): OptionalRollModifier[] => {
        if (!m.splash) return [m];
        const key = keyOf(m);
        if (emitted.has(key)) return [];
        emitted.add(key);
        const pieces = groups.get(key)!;
        const flat = pieces.reduce((sum, p) => sum + (p.bonus || 0), 0);
        const amount = [...pieces.map(p => p.splashDice).filter((d): d is string => !!d), ...(flat ? [String(flat)] : [])].join('+');
        if (!amount) return [];
        const type = pieces.find(p => p.damageType)?.damageType ?? pieces.find(p => p.diceType)?.diceType ?? weaponDamageType;
        const { splash: _s, splashDice: _d, damageType: _t, diceType: _dt, ...rest } = pieces[0];
        const criticalOnly = pieces[0].critical === true;
        const typeIt = DAMAGE_TYPE_IT[type] ?? type;
        return [{
            ...rest, bonus: 0,
            // Player Core 2, «Splash Trait»: the target takes it on a failure, a success or a critical success (not on a critical failure), the other creatures within 5 feet only on a success or a critical success.
            // «Only on a critical hit» (Tidal Crossbow) is a critical success: the target and the creatures around it both take it.
            degreeNote: criticalOnly
                ? `+${amount} ${type} splash damage on a critical hit, to the target and the creatures within 5 feet: not multiplied on a critical hit, not part of this roll's total`
                : `+${amount} ${type} splash damage: to the target on a hit or a miss (not on a critical miss) and to the other creatures within 5 feet only on a hit; not multiplied on a critical hit, not part of this roll's total`,
            degreeNoteIt: criticalOnly
                ? `+${amount} danni da spargimento da ${typeIt} con un colpo critico, al bersaglio e alle creature entro 1,5 m: non si moltiplicano su un colpo critico e non fanno parte del totale di questo tiro`
                : `+${amount} danni da spargimento da ${typeIt}: al bersaglio con un colpo o con un fallimento (non con un fallimento critico) e alle altre creature entro 1,5 m solo con un colpo; non si moltiplicano su un colpo critico e non fanno parte del totale di questo tiro`,
            persistentRoll: { base: amount, multiplies: false, damageType: type, criticalOnly, nonCriticalOnly: false, splash: true },
        }];
    });
}

/** Every atom of a predicate (strings, `or` / `and` / `not` branches, as written), for the conditions the player confirms. */
function collectPredicateAtoms(predicate: unknown, out: string[] = []): string[] {
    if (typeof predicate === 'string') out.push(predicate);
    else if (Array.isArray(predicate)) predicate.forEach(p => collectPredicateAtoms(p, out));
    else if (predicate && typeof predicate === 'object') Object.values(predicate).forEach(v => collectPredicateAtoms(v, out));
    return out;
}

/** Modes picked on the wielded copy of a weapon (`RollOption` suboptions: option -> value), from `EquippedItem.ruleChoices`. */
function weaponPicks(character: Character, weapon: LoadedWeapon): Record<string, unknown> {
    const owned = activeEquipment(character.equipment);
    const entry = owned.find(e => e.id === weapon.id && e.wielded) ?? owned.find(e => e.id === weapon.id);
    return getItemSelections(weapon.rules, entry?.ruleChoices);
}

function weaponModes(character: Character, weapon: LoadedWeapon): Record<string, string> {
    const picked = weaponPicks(character, weapon);
    const out: Record<string, string> = {};
    for (const r of (weapon.rules ?? []) as Array<Record<string, unknown>>) {
        if (r?.key !== 'RollOption' || typeof r.option !== 'string' || !Array.isArray(r.suboptions)) continue;
        const v = picked[camelFlag(r.option)];
        if (typeof v === 'string') out[r.option] = v;
    }
    return out;
}

/**
 * A modifier valid only on the weapons of one group (`group-<group>-damage`, Counterclockwork Focus): it can be armed
 * only from the weapon card, where its id carries the weapon scope. The general situational panel must not offer a tick for it.
 */
export function isWeaponOnlyModifier(m: Pick<OptionalRollModifier, 'selectors' | 'degreeRule' | 'rollTwice' | 'weaponTraits'>): boolean {
    if (m.weaponTraits?.length) return true;
    if (m.selectors.length > 0 && m.selectors.every(s => /^group-.+-damage$/.test(s) || /^slug-.+-damage$/.test(s))) return true;
    // A degree tick on a Strike attack (Final Shot: success -> critical on a firearm) belongs to the weapon card: the outcome is read on that
    // weapon's attack roll, and armed from the general panel it would pass to every weapon. The same for a fortune / misfortune tick on the attack
    // roll (Felicitous Riposte: it is the attack roll of THIS Strike that is rolled twice). A fortune / misfortune tick of a generic attack roll (Sure
    // Strike) also has the spell / impulse attack selectors: it is armed from the window of the attack that rolls it, never from the general panel
    return (!!m.degreeRule || !!m.rollTwice) && m.selectors.length > 0 && m.selectors.every(s => s === 'attack' || s === 'strike-attack' || s === 'ranged-attack' || s === 'spell-attack' || s === 'impulse-attack');
}

/** The optional modifiers the general situational panel lists: weapon-only ones are left out (they appear on the weapon card only). */
export function generalPanelModifiers<T extends Pick<OptionalRollModifier, 'selectors' | 'degreeRule' | 'rollTwice'> & { persistent?: boolean; persistentDice?: string; splash?: boolean }>(mods: T[]): T[] {
    // The persistent dice of a Strike are buttons of the weapon card and its dice window (PersistentStrikeButtons), never a row here
    // AC-only ticks are ticked under the AC (SurvivalHeader / mobile Defense tab, same store): never a second row here (PR #447 review)
    return mods.filter(m => !isWeaponOnlyModifier(m) && !m.persistent && !m.persistentDice && !m.splash && !(m.selectors.length > 0 && m.selectors.every(s => s === 'ac')));
}

/** What the app knows of a weapon for the `item:*` conditions of a rule (strike traits applied, proficiency rank with the card's override). */
export function buildPredicateWeapon(character: Character, baseWeapon: LoadedWeapon, customization: WeaponCustomization | undefined, instanceId?: string): PredicateWeapon {
    const traits = getStrikeTraits(baseWeapon.traits, character, baseWeapon);
    instanceId ??= baseWeapon.instanceId;
    // `instanceId` (the inventory entry of the Strike) lets the rank follow a DESIGNATED weapon's familiarity (Aristocratic Arms) and the weapon be matched as designated
    return { name: baseWeapon.name, id: baseWeapon.id, ...(instanceId ? { instanceId } : {}), ...(baseWeapon.tags ? { tags: baseWeapon.tags } : {}), ...(baseWeapon.ruleSlug ? { slug: baseWeapon.ruleSlug } : {}), group: baseWeapon.group, category: baseWeapon.category, baseItem: baseWeapon.baseItem, traits: traits ?? [], range: baseWeapon.range, damageType: baseWeapon.damageType, hands: baseWeapon.hands, ...((baseWeapon as { thrownUse?: boolean }).thrownUse ? { thrownUse: true } : {}),
        // a data weapon with a range of its own and the thrown trait (dart, javelin): ranged and thrown, never a melee weapon thrown
        ...(!(baseWeapon as { thrownUse?: boolean }).thrownUse && (baseWeapon.range ?? 0) > 0 && (traits ?? []).some(t => /^thrown(?:-\d+)?$/.test(String(t).toLowerCase())) ? { rangedThrownOnly: true } : {}),
        proficiencyRank: getWeaponProficiencyIndexForWeapon(character, { name: baseWeapon.name, baseItem: baseWeapon.baseItem, category: String(baseWeapon.category ?? ''), traits: traits ?? [], group: baseWeapon.group, rangedGroup: baseWeapon.rangedGroup, hands: baseWeapon.hands, range: baseWeapon.range, ...(instanceId ? { instanceId } : {}), proficiencyIndexOverride: proficiencyOverrideIndex(customization?.proficiencyOverride) }) };
}

/**
 * Degree rules that hold on every Strike of this weapon, no tick (Savage Critical, Piercing Critical, Keen Flair): the Foundry rules of the
 * character whose `item:*` conditions the weapon meets, with their natural-d20 condition (`when`) for the roll to read.
 */
export function getWeaponDegreeStatics(character: Character, baseWeapon: LoadedWeapon, customization: WeaponCustomization | undefined, ranged: boolean, instanceId?: string): DegreeAdjustmentRule[] {
    return weaponDegreeRulesFor(character, buildPredicateWeapon(character, baseWeapon, customization, instanceId), ranged ? 'ranged-attack' : 'attack');
}

/** The lowest natural d20 that makes a success critical (19 for Savage Critical / Keen Flair): the roll's critical flag on the die alone, before a AC is typed */
export function criticalNaturalOf(rules: DegreeAdjustmentRule[]): number | undefined {
    const naturals = rules.filter(r => r.adjustments.success === 'to-critical-success' && r.when?.natural !== undefined).map(r => r.when!.natural!);
    return naturals.length ? Math.min(...naturals) : undefined;
}

/** The Strength the Strike adds to its damage; 0 when it adds Dexterity (thief) or no ability: what a bolt of starlight leaves out */
function strengthDamageOf(character: Character, weapon: { traits: string[]; range: number | null }): number {
    const ability = getWeaponAbilityDamageParts(character, weapon);
    return ability.kind === 'strength' || ability.kind === 'propulsive' ? ability.value : 0;
}

/** `baseWeapon` is the loaded weapon (strike traits are applied here, as the dice dialog does). */
export function getWeaponOptionalModifiers(
    character: Character,
    baseWeapon: LoadedWeapon,
    weaponRunes: WeaponRunes | undefined,
    customization: WeaponCustomization | undefined,
    /** Equipped-weapon key (itemKey): the ticks belong to this weapon only */
    scopeKey: string,
    /** excludeMap: leave out the reduced multiple-attack-penalty modifiers (the sheet already shows the MAP row) */
    options: {
        excludeMap?: boolean;
        /** The roll has already resolved deadly. An empty string means no deadly dice for this Strike. */
        criticalDice?: string;
        /** The grip of this Strike (1 or 2 hands): the "weapon damage die" of the feats' extra dice (Instrument of Zeal, Vicious Swing, Brutal Finish, One-Inch Punch...) is the die of that grip, not the raw one */
        hands?: 1 | 2;
    } = {},
): OptionalRollModifier[] {
    // Extra dice of striking: the one function of the roll (none for a weapon with more than one own die)
    const strikingBonus = getStrikingDice(character, baseWeapon, weaponRunes?.strikingRune);
    const weapon = { ...baseWeapon, traits: getStrikeTraits(baseWeapon.traits, character, baseWeapon), strikingBonus, strikingGrade: getStrikingGrade(character, weaponRunes?.strikingRune, baseWeapon) };
    const ranged = isRangedWeapon(weapon);
    // `scopeKey` is the entry's key (instanceId, the id for a legacy entry): the rank of a designated weapon (familiarity) is read for THIS weapon
    const predicateWeapon = buildPredicateWeapon(character, baseWeapon, customization, scopeKey);
    const damageDice = countStrikeRuleDice(baseWeapon, strikingBonus);
    // The weapon as it is gripped: the "weapon damage die" of a feat's extra dice (Megaton Strike, Exemplar ikons, Monk's One-Inch Punch / Tiger Slash)
    // is the die of this grip (two-hand-dN in two hands, jousting-dN in one). Without the grip the raw die stays.
    // The die is the one the sheet's base damage shows in this grip, steps included (getGripWeaponDamage = calculateWeaponDamage's die).
    const gripWeapon = options.hands ? { ...weapon, damage: getGripWeaponDamage(character, weapon, options.hands === 2, { customization, instanceId: scopeKey }) } : weapon;
    // The "weapon damage die" of the dice that exist only on a critical hit (Brutal Critical, Sacred Weapon, Fatal Bullet, Instrument of Zeal / Slaughter): on a
    // critical hit a fatal weapon's dice are of the fatal size (Player Core, «Fatal»)
    const fatal = fatalDieOf((weapon.traits ?? []).map(String));
    const criticalDie = fatal ? `d${fatal}` : /^\d+(d\d+)/.exec(String(gripWeapon.damage))?.[1];
    const withCriticalDie = (m: OptionalRollModifier): OptionalRollModifier[] => {
        const key = m.dice?.includes('d(arma)') ? 'dice' : m.persistentDice?.includes('d(arma)') ? 'persistentDice' : undefined;
        if (!key) return [m];
        return criticalDie ? [{ ...m, [key]: m[key]!.replace('d(arma)', criticalDie) }] : [];
    };
    // `scopeKey` is the entry's key: it also says which entry the armor innovation's Offensive Boost (Persistent Boost) is on
    const rogue = viewForClass(character, 'Rogue');
    const classStrike = getClassFeatureStrikeDamage(character, { ...gripWeapon, instanceId: gripWeapon.instanceId ?? scopeKey, damageDice });
    const mods = [
        // The plain damage roll also matches melee-damage selectors: a ranged Strike must not be offered the melee-only ones
        ...filterOptionalModifiers(listOptionalRollModifiers(character, { forStrike: true }), [ranged ? 'ranged-attack' : 'attack', ...(ranged ? [] : ['melee-attack']), 'damage', ...(ranged ? ['ranged-damage'] : ['melee-damage']), ...(baseWeapon.category === 'unarmed' ? ['unarmed-damage', 'unarmed-attack'] : []), ...(baseWeapon.group ? [`group-${String(baseWeapon.group).toLowerCase()}-damage`] : []), `slug-${baseWeapon.ruleSlug ?? foundrySlug(baseWeapon.name)}-damage`, ...(baseWeapon.baseItem ? [`slug-${baseWeapon.baseItem}-damage`] : [])])
            .filter(m => m.source !== 'Crossbow Crack Shot' || crackShotApplies(character, scopeKey ?? baseWeapon.instanceId ?? baseWeapon.id))
            .filter(m => !ranged || !m.selectors.every(s => s === 'melee-damage'))
            .filter(m => !m.weaponTraits || weaponTraitsMatch(m.weaponTraits, weaponFilterTraits(weapon)))
            // Rules bound to a kind of weapon (item:group:*, item:trait:*, item:category:*...) only reach the weapons that can satisfy them
            .flatMap(m => filterConditionsForWeapon(m, predicateWeapon) ?? [])
            .flatMap(withCriticalDie),
        // Extra damage written in the weapon's own Foundry rules (Blood Red Bludgeon, Callooh Callay, Fungicidal Hatchet)
        ...getWeaponOwnRuleModifiers(baseWeapon, getEffectiveToggles(character), weaponModes(character, baseWeapon), weaponPicks(character, baseWeapon), /^\d+(d\d+)/.exec(String(gripWeapon.damage))?.[1]),
        // ...and what those rules add to the attack roll when it depends on the target (Boastful Hunter, bored: not against an animal)
        ...getWeaponOwnAttackModifiers(baseWeapon, getEffectiveToggles(character)),
        // The active effects on the weapon the player picked (spellhearts' bleed, Grudgestone, Slayer's Stone...): `scopeKey` is the inventory entry, the Handwraps reach the unarmed Strikes
        ...getWeaponEffectModifiers(character, { instanceId: scopeKey, unarmed: baseWeapon.category === 'unarmed', damageType: baseWeapon.damageType, traits: weapon.traits ?? [], propertyRunes: weaponRunes?.propertyRunes ?? [], strikeId: baseWeapon.id, group: baseWeapon.group },
            /^\d+(d\d+)/.exec(String(gripWeapon.damage))?.[1], { damageDice, strikingBonus, potency: weaponRunes?.potencyRune ?? 0 },
            strengthDamageOf(character, weapon)),
        // The loaded ammunition's own damage (Elemental Ammunition's persistent dice, Gravebane, Rhino Shot...): ticks of THIS Strike (the weapon card's «loaded ammunition» pick)
        ...getLoadedAmmoDamageModifiers(character, scopeKey, baseWeapon, getEffectiveToggles(character)),
        // The loaded ammunition's attack bonus against a target of metal (Magnetic Shot): a tick the player confirms with the target's trait
        ...getLoadedAmmoAttackModifiers(character, scopeKey, baseWeapon),
        ...getStratagemStrikeModifiers(viewForClass(character, 'Investigator'), options.hands === 2 ? { ...weapon, hands: 2 } : weapon,
            customization?.attackAbilityOverride, weaponRunes?.potencyRune, scopedModifierId(scopeKey, 'strategic-strike')),
        // Ruffian: the damage-die limit is the die the weapon is used with ("apply any abilities that alter the damage die size first")
        // the Rogue's Sneak Attack, critical specialization, debilitations and manual ticks also when the Rogue is the Dual Class
        // second class (on its view: its racket, its class DC)
        ...getSneakAttackStrikeModifiers(rogue, gripWeapon),
        ...getRogueCriticalSpecializationModifiers(rogue, gripWeapon),
        ...getDebilitatingStrikeModifiers(rogue),
        ...getPoisonWeaponModifiers(character, baseWeapon),
        ...getRogueManualStrikeModifiers(rogue),
        ...classStrike.optional,
        ...gunslingerStrikeModifiers(character, gripWeapon, (predicateWeapon.proficiencyRank ?? 0) * 2),
        // The persistent damage of the property runes (flaming, wounding…): a roll of its own
        ...runePersistentModifiers(weaponRunes?.propertyRunes ?? [], activeRunesOf(character.activeConditionalDamage, scopeKey), damageDice),
        ...getStrikeMapModifiers(character, weapon),
        ...getEnchantingShotModifiers(character, weapon, weaponRunes),
        ...getEldritchShotStrikeModifiers(character, weapon),
        ...getSpellstrikeStrikeModifiers(character, ranged, String(baseWeapon.group ?? '').toLowerCase() === 'firearm', (weapon.traits ?? []).includes('concussive')),
        ...(ranged ? [] : getShatteringSpellstrikeModifiers(character)),
        ...getSurfaceTensionModifiers(character, damageDice),
        // An alchemical bomb's own persistent and splash damage (and Artokus's Fire's combined persistent): rolls of their own on the bomb's Strike (the merges below make them buttons)
        ...getBombOwnModifiers(character, baseWeapon),
        // Bespell Strikes (+ Secrets of Steel): the extra damage of the weapon or unarmed attack the player siphons the last spell into (a tick the player arms, never always on)
        ...getBespellStrikesModifiers(character),
        // the Swashbuckler's finishers and feats also when it is the Dual Class second class (on its view: its style)
        ...getSwashbucklerStrikeModifiers(viewForClass(character, 'Swashbuckler'), baseWeapon, weaponRunes, options.criticalDice),
        // gripWeapon already carries the die of the grip with its steps: Vicious Swing / Brutal Finish read it from `weapon.damage`
        // `catalogDamage`: the die the CATALOGUE gives the weapon (baseWeapon already carries Deadly Simplicity / an innovation): an increase never comes on top of one it has
        ...getFighterStrikeModifiers(character, gripWeapon, weaponRunes, { hands: options.hands, damageDice, catalogDamage: getWeapons().find(w => w.id === baseWeapon.id)?.damage }),
        ...getMonsterHunterModifiers(character),
        // Triangulate: its condition (you and your spotter see the target) is a table fact, so a tick that brings its range penalty rule (weaponRange.ts)
        ...getRangeIncrementTicks(character, weapon),
        ...aquaticAttackTicks(character, baseWeapon.damageType, weaponRunes, baseWeapon.category, ranged),
        ...getCourageousAnthemModifiers(character),
        ...getBlazingMutagenModifiers(character, ranged),
        ...getMonkActionStrikeModifiers(character, gripWeapon),
        // Cutthroat Grapple, Aerial Piledriver: the feat's action is a Strike with extra damage (strikeActionTicks.ts)
        ...getStrikeActionTicks(character, baseWeapon, { ranged, weaponDice: damageDice }),
        // Backswing and Forceful, for every weapon that has the trait (its own, or one a feat's toggle gives it: Follow-Up Assault)
        ...getWeaponTraitTicks(character, weapon.traits ?? [], damageDice, character.variantRules?.automaticBonusProgression ? getABPBonuses(character.level || 1).potency : weaponRunes?.potencyRune ?? 0),
        // Instrument of Zeal / Slaughter: dice of the weapon's die in this grip (the die the sheet shows, steps included)
        ...getChampionCriticalDiceModifiers(character, criticalDie ?? ''),
        // The supporting animal companion's benefit (Support action, until the start of your next turn): rolls of their own and the horse's charge
        ...getCompanionSupportModifiers(character, { ranged, weaponDice: damageDice, damageType: baseWeapon.damageType, traits: (weapon.traits ?? []).map(String) }),
    ];
    // A `group-<group>-damage` modifier has already been narrowed to this weapon's group: the weapon's damage roll
    // asks for `damage`/`ranged-damage`, which would never match the group selector, so the tick must also answer to `damage`.
    // (the same for `unarmed-damage`, the selector of an unarmed Strike's extra damage: Fang Sharpener)
    const forRoll = (m: OptionalRollModifier): OptionalRollModifier => m.selectors.some(s => /^group-.+-damage$|^unarmed-damage$|^slug-.+-damage$/.test(s)) && !m.selectors.includes('damage')
        ? { ...m, selectors: [...m.selectors, 'damage'] }
        : m;
    // `@weapon.*` values (Fang Sharpener: 1 bleed per weapon die): worked out here, where the weapon of the Strike is known; a formula that stays
    // unresolved (`@weapon.level`, a value of 0) is no tick
    const formulaInput = {
        damageDice,
        // `@weapon.system.runes.striking` is the rune's grade, also on a weapon whose dice it does not raise
        strikingBonus: weapon.strikingGrade ?? strikingBonus,
        potency: character.variantRules?.automaticBonusProgression ? getABPBonuses(character.level || 1).potency : weaponRunes?.potencyRune ?? 0,
    };
    const multiplyRules = mods.some(m => m.weaponFormula && m.weaponRuleSlug)
        ? getActiveRules(character, ['AdjustModifier']).filter(r => r.rule.mode === 'multiply' && typeof r.rule.slug === 'string')
        : [];
    const resolved = mods.flatMap((m): OptionalRollModifier[] => {
        // PC2 p. 169: Lethal Finisher replaces the entire Precise Strike contribution.
        if (m.source === 'Lethal Finisher') {
            const dice = classStrike.optional.find(t => t.source === 'Precise Strike' && t.dice);
            if (!dice) return [];
            return [{ ...m, bonus: m.bonus + dice.bonus, exclusiveGroup: scopedModifierId(scopeKey, 'precise-strike') }];
        }
        // Flying Blade: the flat and the dice are alternative ticks of this weapon.
        if (m.id.startsWith('classFeature:precise-strike:')) return [{ ...m, exclusiveGroup: scopedModifierId(scopeKey, 'precise-strike') }];
        if (!m.weaponFormula) return [m];
        // A rule of a weapon (Chaplain's Cudgel) belongs to that weapon alone; its `item:id:` atom is no condition to confirm
        if (m.ownerItemId && m.ownerItemId !== baseWeapon.id) return [];
        const formula = resolveWeaponFormula(m.weaponFormula, formulaInput);
        const bonus = formula === undefined ? undefined : evaluateRuleNumber(formula, character);
        if (!bonus) return [];
        const { weaponFormula: _formula, persistent, ownerItemId, weaponRuleSlug, ...plain } = m;
        const rest = ownerItemId ? { ...plain, conditions: plain.conditions.filter(c => !c.startsWith('item:id:')) } : plain;
        // Persistent damage (Fang Sharpener: persistent bleed per weapon die) is taken at the end of the target's turns: a reminder with the number, never in the total
        // (kept as a marked piece here: mergePersistentReminders joins the pieces of one weapon into a single reminder)
        const base: OptionalRollModifier = persistent ? { ...rest, bonus, persistent: true } : { ...rest, bonus };
        // AdjustModifier multiply of the same rule (Undead Slayer: double against vampires): a second tick with the doubled value and the extra
        // condition; the two never stack (arming one switches the other off)
        const extras = multiplyRules
            .filter(r => r.source.name === m.source && r.rule.slug === weaponRuleSlug && Number.isFinite(Number(r.rule.value)) && Number(r.rule.value) !== 1)
            .map((r, i): OptionalRollModifier => {
                const factor = Number(r.rule.value);
                const extraConditions = collectPredicateAtoms(r.rule.predicate);
                const id = `${m.id}:x${factor}:${i}`;
                const doubled = persistent ? { ...rest, bonus: bonus * factor, persistent: true } : { ...rest, bonus: bonus * factor };
                return { ...doubled, id, name: `${m.name} (×${factor})`, conditions: [...new Set([...rest.conditions, ...extraConditions])], exclusiveWith: [m.id] };
            });
        if (extras.length === 0) return [base];
        return [{ ...base, exclusiveWith: [...(base.exclusiveWith ?? []), ...extras.map(x => x.id)] }, ...extras];
    });
    // Outcome notes (strikeOutcomeNotes.ts): Final Shot's tick carries its note, and the ticks that only carry notes (Loose Cannon, Five-Gods Ram...) join the list
    const withNotes = [...attachOutcomeNotes(resolved), ...getStrikeOutcomeNoteTicks(character, baseWeapon, { weaponDice: damageDice, instanceId: scopeKey, existing: resolved })];
    // A merciful weapon: no persistent piece of any source (filtered before the merge, which would keep a reminder without an amount)
    const dealt = dealtByWeapon(withNotes, weaponRunes?.propertyRunes ?? []);
    const direct = !hasNoDirectDamage(baseWeapon.damage) || !!customStrikeBase(baseWeapon.damage, customization);
    const noFire = suppressesFire(character, weaponRunes);
    const rolls = mergeSplashRolls(mergePersistentReminders(dealt, String(baseWeapon.damageType ?? '')), String(baseWeapon.damageType ?? ''))
        .filter(m => !noFire || m.persistentRoll?.fromCompanion || (m.persistentRoll?.damageType ?? m.damageType ?? m.diceType) !== 'fire')
        .filter(m => !(options.excludeMap && m.mapPenalty !== undefined))
        .filter(m => direct || m.persistentRoll || !m.selectors.every(s => /(?:^|-)damage$/.test(s)));
    return rolls.map(m => ({
        // Burn It!: +1 status to persistent fire damage, in the dice of the persistent roll (the critical / triple buttons multiply the total, bonus included)
        ...forRoll(m.persistentRoll && !m.persistentRoll.splash && !m.persistentRoll.fromCompanion ? { ...m, persistentRoll: { ...m.persistentRoll, base: addPersistentBonus(m.persistentRoll.base, getPersistentDamageBonus(character, m.persistentRoll.damageType)) } } : m),
        id: scopedModifierId(scopeKey, m.id),
        ...(m.source === 'Crossbow Crack Shot' || m.id === 'barbarian:furious-finish'
            ? { singleStrike: 'window' as const, sharedAcross: ['attack', 'damage'] } : {}),
        ...(m.exclusiveGroup?.startsWith('gunslinger:') ? { exclusiveGroup: scopedModifierId(scopeKey, m.exclusiveGroup) } : {}),
        // Alternatives of this weapon's own ticks name each other by base id: scope them too, or arming one would never switch the other off
        ...(m.exclusiveWith ? { exclusiveWith: m.exclusiveWith.map(other => scopedModifierId(scopeKey, other)) } : {}),
    }));
}
