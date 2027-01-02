import { missingCustomGear } from './customGear';
import { customTraitId } from './customTerms';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
// Strike data shared by the Weapons panel (src/components/desktop/WeaponsPanel.tsx) and the print sheet
// (utils/printStrikes.ts). Moved out of the panel without changing behaviour: the panel calls these functions, so the
// attack bonus, the damage text and the trait list have ONE formula. Pure: no React, no hooks.
import type { Character, EquippedItem, WeaponCustomization, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { customStrikeBase, getWeaponAttackBonus, getWeaponAttackAbility, attackContribution, getStrikingDice, getWeaponAbilityDamageParts, damageModifiers, withoutBombRunes } from './pf2e-math';
import { getWeaponProficiencyBonus, getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { countStrikeRuleDice, hasNoDirectDamage } from './strikeRuleDice';
import { getWeaponEffectNotes, getWeaponEffectProperties, getWeaponEffectRunes, getWeaponEffectStrikeData, type WeaponEffectTarget } from './weaponChoiceEffects';
import { increaseWeaponDie } from './weaponDie';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import type { ExistingBonuses } from './optionalRollStore';
import { isExemplarSpiritStrike } from './exemplarImmanence';
import { applyWeaponOwnDamageType,weaponAlwaysOnDamage, weaponOwnAttackBuffs, weaponToggledFlatDamage, weaponToggledStateDice } from './weaponOwnRules';
import { applyWeaponInnovation, hasInnovationCritSpec } from './inventorWeapon';
import { applyDeadlySimplicity } from './clericWeapon';
import { isHardlightBarrierShield } from './hardlightBuckler';
import { applyMonkStrikeAlterations, hasAutoCriticalSpecialization } from './monkStrikeAlterations';
import { applyAgileShieldGripTrait } from './agileShieldGripTrait';
import { applyStrikeAlterationTraits, applyStrikeRuleProperties, deityFavoredIdsOf, strikeAlterationRunes, withVirtualRunes } from './grantedStrikeAlterations';
import { INSTINCT_UNARMED_STRIKE_TAG, itemAlterationDamageType, itemAlterationFacesOverride, itemAlterationFacesRead, itemAlterationRuneNotRead, itemAlterationTraitMode, strikePropertyKind } from './strikePropertyRules';
import { isAnimalInstinctStrike, isBestialRageActive, SPIDER_WEB_ID } from './barbarianAnimalInstinct';
import { coreCannonPotency, isCoreCannonStrike } from './coreCannonRune';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { buildSheetFacts, foundrySlug, getActiveRules } from './activeRules';
import { applyWeaponCustomOptions } from './weaponCustomOptions';
import { getEffectiveWieldedHands } from './weaponGrip';
import { suppressesFire } from './rangeToggles';
import { activeRunesOf } from './conditionalDamage';
import { itemKey } from './equipmentInstance';
import { getEffectiveToggles } from './situationalToggles';
import { FIST_WEAPON_ID, HANDWRAPS_ID, getFistWeapon, hasSecondGlovePair, resolveUnarmedRunes } from './fistStrike';
import { getGrantedUnarmedStrikes, heritageAttackReplacesFist, isStrikeStanceActive } from './grantedUnarmedStrikes';
import { fusionWeaponFilter } from './fuseStance';
import { wieldedWeapons } from './wieldedWeapons';
export { getFourberie } from './wieldedWeapons';
import { getMindWeapon, getMindProjectileWeapon, getMindWeaponRunes } from './mindSmithWeapon';
import { activeEquipment, shownEquipment } from './grantedItemsActive';
import { getStrikeTraits } from './championSanctification';
import { applyBlessedArmamentRune, hasBlessedArmamentCritSpec } from './championBlessingSystem';
import { applySpellheartRunes } from './spellheartPassives';
import { calculateMAP, formatAttackWithMAP, hasTwoHandTrait } from './weaponCalculations';
import { hasJoustingTrait } from './weaponJousting';
import { getPassiveMapStep } from './strikeMap';
import { getEnhancedWeaponName } from './weaponName';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { localizeSpellDamage } from './spellText';
import { strikeTraitText, traitNameIt } from './traitLabel';
import { getWeaponCritSpec } from '../data/weaponCriticalSpecialization';
import { hasGrantedCriticalSpecialization, getAlternateCritSpecGroup } from './grantedCritSpec';
import { VERDANT_WEAPON_INSTANCE } from './druidGaps';
import { getStrikeReach } from './strikeReach';
import { applyLoadedAmmo } from './loadedAmmo';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { isMagicalByRunes, weaponRunesBeyondBase, withBaseRunes } from './baseRunes';
import { isRangerPreyCritSpecOn } from './rangerWeaponEffects';
import { isBardCompositionOn } from './bardComposition';
import { isUnderseaPrivateerCritSpecOn } from './underseaPrivateer';
import { hasBrutalityCritSpec } from './barbarianFeatEffects';
import { hasMilitaryExpertiseCritSpec } from './commanderSimpleFeats';

export const SHIELD_BASH_NAME = 'Shield Bash';

/**
 * The damage a weapon's own rules add to EVERY Strike (`ruleExtraDamage` of the Strike item): always derived from the rules, never stored. The weapon card and the preview of the
 * options window (WeaponsPanel `getPreview`) read the same function, so the preview shows what the Strike will roll.
 */
export function deriveRuleExtraDamage(
    rules: Array<Record<string, unknown>> | undefined,
    /** The roll options that are on and the Strike's own damage type: a flat bonus behind the weapon's own switches (Retribution Axe +2) joins the damage while the switches say so */
    toggled?: { toggles: ReadonlySet<string>; weaponDamageType: string },
): Array<{ id: string; amount: string; damageType: string }> | undefined {
    const alwaysOn = [...weaponAlwaysOnDamage(rules), ...(toggled ? weaponToggledStateDice(rules, toggled.toggles) : []), ...(toggled ?weaponToggledFlatDamage(rules, toggled.toggles, toggled.weaponDamageType).filter(f => f.bonusType === 'untyped').map(({ amount, damageType }) => ({ amount, damageType })) : [])];
    return alwaysOn.length > 0 ? alwaysOn.map((e, i) => ({ id: `rule-${i}`, ...e })) : undefined;
}

/** Attack bonus of a weapon, minus the MAP step. The single attack calculation lives in pf2e-math (getWeaponAttackBonus). */
export function getStrikeAttackBonus(
    character: Character,
    weapon: LoadedWeapon,
    mapPenalty: number = 0,
    runesOverride?: WeaponRunes,
    equippedItem?: EquippedItem,
): number {
    const equippedEntry = equippedItem ?? activeEquipment(character.equipment).find(e => e.id === weapon.id);

    // The single attack calculation (pf2e-math.ts): ability, per-weapon rank (weapon familiarity / Unconventional Weaponry),
    // potency rune or ABP, manual bonus, condition penalties stacked with the buffs. The row only supplies the item's data.
    return getWeaponAttackBonus(character, weapon, {
        // The inventory entry: a weapon a feat DESIGNATED (Aristocratic Arms) takes the lower category's proficiency for this Strike
        ...(equippedEntry?.instanceId ? { instanceId: equippedEntry.instanceId } : {}),
        runes: runesOverride ?? (equippedEntry?.runes as WeaponRunes | undefined),
        customization: equippedEntry?.customization as WeaponCustomization | undefined,
    }) - mapPenalty;
}

/**
 * The typed bonuses already inside the attack bonus and the damage formula of a Strike (the character's buffs that
 * `getWeaponAttackBonus` / `calculateWeaponDamage` fold in, and the potency rune / ABP as an item bonus). The dice window
 * hands them to `applyArmedModifiers` / `applyArmedToFormula`: an optional tick of the same type (Courageous Anthem
 * circumstance on top of United Assault) then keeps only the highest instead of adding up (PC1 "Bonuses": same type, highest counts).
 * Same filter as the two calculations: no conditional buff, a weapon-trait filter must match, `strike-damage` counts as `damage`.
 */
export function getStrikeExistingBonuses(
    character: Character,
    weapon: LoadedWeapon,
    runes?: WeaponRunes,
    customization?: WeaponCustomization,
    /** The always-on flat damage of the class features already in the damage (`getClassFeatureStrikeDamage(...).flat`): the typed ones count */
    classFlat: Array<{ value: number; bonusType: string }> = [],
): { attack: ExistingBonuses; damage: ExistingBonuses } {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const attackAbility = getWeaponAttackAbility(character, weapon, customization?.attackAbilityOverride, penalties, runes?.potencyRune);
    const attack = attackContribution(character, weapon, attackAbility, penalties, runes?.potencyRune).existing;
    // Only one proficiency bonus counts: the level Martial Experience gives to an untrained weapon is not added again by the tick of the Warrior's Training Ring
    const untrainedLevel = getWeaponProficiencyRankForWeapon(character, weapon) === 0 ? getWeaponProficiencyBonus(character, weapon.category, 0) : 0;
    if (untrainedLevel > 0) attack.push({ type: 'proficiency', bonus: untrainedLevel, selector: 'attack' });
    if (hasNoDirectDamage(weapon.damage) && !customStrikeBase(weapon.damage, customization)) return { attack, damage: [] };
    const { kind } = getWeaponAbilityDamageParts(character, weapon, penalties);
    const damage = damageModifiers(character, weapon, kind, penalties).existing;
    for (const f of classFlat) if (f.value !== 0 && ['circumstance', 'status', 'item'].includes(f.bonusType)) damage.push({ type: f.bonusType as 'circumstance' | 'status' | 'item', bonus: f.value, selector: 'damage' });
    return { attack, damage };
}

/**
 * The runes of a Strike an ITEM gives (the Rod of Razors' flechette: its `runes-potency` / `runes-striking` alterations are `@item.system.runes.*`): the item's own,
 * i.e. its built-in ones (`baseRunes`, `system.specific.runes` included) merged with what the player etched, the highest of each, never their sum (`withBaseRunes`).
 * Undefined for an unarmed Strike (the handwraps path) and for an item without runes.
 */
function grantedStrikeRunes(character: Character, strike: LoadedWeapon): WeaponRunes | undefined {
    if (!strike.grantedByItem || strike.category === 'unarmed') return undefined;
    // Several copies can share the game id (two Rods): the one in use (wielded, then worn / invested) is the one that gives the Strike, not the first in the list
    const copies = (character.equipment ?? []).filter(e => e.id === strike.grantedByItem);
    const entry = copies.find(e => e.wielded) ?? copies.find(e => e.worn || e.invested) ?? copies[0];
    if (!entry) return undefined;
    const runes = withBaseRunes(entry).runes as WeaponRunes | undefined;
    return runes && Object.keys(runes).length > 0 ? runes : undefined;
}

/**
 * Every Strike line of the sheet, in the order the Weapons panel lists them: Fist, granted unarmed Strikes, the mind weapon,
 * the Shield Bash of the equipped shield, then the wielded weapons (stances replace them all). `allWeapons` is the weapon catalog.
 */
export function getEquippedStrikeItems(character: Character, allWeapons: LoadedWeapon[], options: { includeInactive?: boolean } = {}) {
    // Wielded entries with their weapon definition and full data
    const mapWielded = (entries: EquippedItem[]) => wieldedWeapons(character, allWeapons, entries)
        .map(({ item, def }) => {
            if (!def || item.id === HANDWRAPS_ID) return null;
            // Only explicit pack filters read free labels. Never put them into Foundry predicates.
            const labels = def.id.startsWith(CUSTOM_ID_PREFIX) ? [...new Set(def.traits.filter(t => !customTraitId(t)))] : [];
            const weaponDef = labels.length ? { ...def, traits: def.traits.filter(t => !labels.includes(t)), customTraitLabels: labels } : def;

            // The grip really held (weaponGrip.ts, shared with free hands, Twin Parry and the dice preview): a weapon that needs two hands by its own usage is in one
            // hand only while a jousting trait allows it (own, custom, or Jousting Mount on); with the trait gone the saved one-hand grip is IGNORED, never cleared
            // (QA D9: the Crossbow stayed in one hand after Jousting Mount was switched off)
            const isTwoHanded = getEffectiveWieldedHands(character, item, weaponDef) === 2;

            // The dice the weapon's own rules add to EVERY Strike (Godsbreath Bow's 1d6 bludgeoning, Mammoth Bow's 2d6, Bottled Sunlight's 1d4 fire): the same entries as a
            // custom «extra damage», read by the roll and the breakdown (the weapon card offers no tick for them: weaponOwnRules.ts)
            const ruleExtraDamage = deriveRuleExtraDamage(weaponDef.rules as Array<Record<string, unknown>> | undefined, { toggles: getEffectiveToggles(character), weaponDamageType: weaponDef.damageType });
            // The rule's damage is a field of the Strike item of its own (`ruleExtraDamage`), NEVER part of `customization`: the options window saves `customization`, so it can
            // neither be stored nor doubled, and the player cannot edit it as their own extra damage. Always derived from the rules: whatever a writer stored under that key is overwritten
            return {
                ...item,
                ruleExtraDamage,
                weaponData: (() => {
                    // The head picked on the weapon can change its base damage type (Chimera Flail: piercing with the dragon and lion heads)
                    const ownType = applyWeaponOwnDamageType(weaponDef, item.ruleChoices, getEffectiveToggles(character));
                    // Flowing Spirit Strike / Heaven Rains an Ending (switch on): all the Strike's damage is spirit
                    const own = ownType.damageType !== 'spirit' && isExemplarSpiritStrike(character, { id: item.id, instanceId: item.instanceId, name: weaponDef.name, traits: weaponDef.traits ?? [], range: weaponDef.range ?? null })
                        ? { ...ownType, damageType: 'spirit' }
                        : ownType;
                    const base = item.innovation === 'weapon' ? applyWeaponInnovation(character, own) : own;
                    return applyDeadlySimplicity(character, base);
                })(),
                isTwoHanded,
                isFist: false,
                isShieldBash: false,
                isGranted: false,
            };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
    const wielded = mapWielded(activeEquipment(character.equipment));
    // Only the Weapons panel asks for the inactive granted weapons (K16 P3): a wielded granted weapon whose source went
    // invalid stays visible as a grey card (so it can be removed), after the live Strikes. getStrikeLine skips its attack and
    // the print sheet / every other reader keep the active ones only.
    const inactiveWielded = options.includeInactive ? mapWielded(shownEquipment(character.equipment).filter(e => e.grantedInactive)) : [];

    // Every character always has a Fist unarmed Strike (d6 with the Monk's Powerful Fist); never stored in equipment
    const fistWeapon = applyDeadlySimplicity(character, getFistWeapon(character));
    const fistItem = {
        id: FIST_WEAPON_ID,
        name: fistWeapon.name,
        bulk: 0,
        ...(character.equipment.find(e => e.id === FIST_WEAPON_ID && !e.wielded) ?? {}),
        weaponData: fistWeapon,
        isTwoHanded: false,
        isFist: true,
        isShieldBash: false,
        isGranted: false,
    };
    // Ancestry/heritage/feat unarmed Strikes (claws, jaws...) and stance Strikes; during a stance they replace the others
    const granted = getGrantedUnarmedStrikes(character).map(w => ({
        id: w.id, name: w.name, bulk: 0, weaponData: w, isTwoHanded: false, isFist: true, isShieldBash: false, isGranted: true, runes: grantedStrikeRunes(character, w),
        // The fixed extra damage of the Strike's own rules (Core Cannon's 3d6 force): the same entries as a custom «extra damage», read by the roll and the breakdown
        ruleExtraDamage: w.ruleExtraDamage?.length ? w.ruleExtraDamage.map((e, i) => ({ id: `rule-${i}`, ...e })) : undefined,
    }));
    // AdjustStrike rules that add a trait, a material or a property rune (Ghost Dedication, Moonsilver Necklace, a bomb's own silver, Shadow of Death...): every Strike
    // (the ones a rule gives were already altered with their tags: grantedStrikeAlterations.ts)
    const strikeRules = getActiveRules(character, ['AdjustStrike']).filter(ar => strikePropertyKind(ar.rule) !== undefined);
    // ItemAlteration rules that add or remove a trait of a weapon (Diamond Fists, Hilt Hammer, Raise Haft, Fang Sharpener...): the traits the sheet decides (strikeAlterationTraits)
    const itemAlterations = getActiveRules(character, ['ItemAlteration']);
    const alterationRules = itemAlterations.filter(ar => itemAlterationTraitMode(ar.rule) !== undefined || itemAlterationFacesRead(ar.rule, ar.source.slug ?? '') || itemAlterationFacesOverride(ar.rule) !== undefined || itemAlterationDamageType(ar.rule) !== undefined);
    // ItemAlteration rules that give a Strike the effect of a potency / striking rune (Phantom Shroud, Unholy Plate, Lion's Shield, Berserker's Cloak): the higher of the real rune and this one
    const runeRules = itemAlterations.filter(ar => itemAlterationRuneNotRead(ar.rule, ar.source.slug ?? '') === null);
    const strikeFacts = strikeRules.length > 0 || alterationRules.length > 0 || runeRules.length > 0 ? buildSheetFacts(character) : undefined;
    const deityFavoredIds = deityFavoredIdsOf(character);
    // A stance's Strikes are built from the stance (not from a rule that names them), so they take the rules here
    if (isStrikeStanceActive(character)) {
        // The runes the ItemAlteration rules give a stance's Strike (lotto H6: Berserker's Cloak raises the jaws and claws of the animal instinct, tag `instinct-unarmed-strike`), by max with its own
        // Only a Strike that a rule really raises is resolved here (the handwraps' runes first, then the max entry by entry, as the other Strikes below): the others stay as they were
        // Like the normal branch below (D6): EVERY stance Strike leaves with its runes resolved once (`runesResolved`), the virtual ones only when a rule raises them
        const withStanceRunes = <G extends (typeof granted)[number]>(g: G): Omit<G, 'runes'> & { runes: WeaponRunes | undefined; runesResolved: true } => {
            const resolved = resolveUnarmedRunes(character, g.weaponData, g.runes);
            const tags: ReadonlySet<string> = isAnimalInstinctStrike(g.weaponData.id) ? new Set([INSTINCT_UNARMED_STRIKE_TAG]) : new Set<string>();
            const virtual = strikeFacts && runeRules.length > 0
                ? strikeAlterationRunes(g.weaponData, g.weaponData.ruleSlug ?? foundrySlug(g.weaponData.name), tags, runeRules, strikeFacts, { handsHeld: 1 })
                : undefined;
            const runes = virtual && (virtual.potency > 0 || virtual.striking > 0) ? withVirtualRunes(resolved, virtual) as WeaponRunes | undefined : resolved;
            return { ...g, runes, runesResolved: true as const };
        };
        const stanceItems = granted.map(g => {
            // As below, Diamond Fists checks the original traits before ItemAlteration adds forceful and deadly.
            // Class features also apply when there are no active rules to evaluate.
            const monk = applyMonkStrikeAlterations(g.weaponData, character);
            const withProperties = strikeFacts ? applyStrikeRuleProperties(monk, strikeRules, strikeFacts, { deityFavoredIds }) : monk;
            const weaponData = strikeFacts ? applyStrikeAlterationTraits(withProperties, alterationRules, strikeFacts, { deityFavoredIds }) : withProperties;
            return withStanceRunes({ ...g, weaponData });
        });
        return [...stanceItems, ...inactiveWielded];
    }
    // Mind Smith Dedication: the mind weapon is derived from the feat's picks (never in equipment), shown like a granted Strike
    const mindWeapon = getMindWeapon(character);
    // Mind Projectiles adds the ranged form (30 ft, 1d6) next to the melee one
    const mindWeaponItems = [mindWeapon, getMindProjectileWeapon(character)].filter((w): w is NonNullable<typeof w> => !!w).map(w => ({
        id: w.id, name: w.name, bulk: 0, weaponData: w, isTwoHanded: w.hands === 2, isFist: true, isShieldBash: false, isGranted: true, runes: getMindWeaponRunes(character), customization: undefined,
    }));
    const shieldBashDef = character.equippedShield && !missingCustomGear(character.equippedShield, 'shields') && !isHardlightBarrierShield(character.equippedShield) ? allWeapons.find(w => w.name === SHIELD_BASH_NAME) : undefined;
    const shieldBashItems = shieldBashDef ? [{
        id: shieldBashDef.id,
        name: shieldBashDef.name,
        bulk: 0,
        ...(character.equipment.find(e => e.id === shieldBashDef.id && !e.wielded) ?? {}),
        weaponData: shieldBashDef,
        isTwoHanded: false,
        isFist: true,
        isShieldBash: true,
        isGranted: false,
    }] : [];
    // An Awakened Animal's own attack takes the place of the Fist (heritageAttackReplacesFist)
    const allowed = fusionWeaponFilter(character);
    const all = allowed
        ? [...granted.filter(g => g.id.startsWith('stance-')), ...wielded.filter(w => allowed(w.weaponData, w.wielded?.hands)), ...inactiveWielded]
        : [...(heritageAttackReplacesFist(character) ? [] : [fistItem]), ...granted, ...mindWeaponItems, ...shieldBashItems, ...wielded, ...inactiveWielded];
    // Monk class features/feats alter the traits, damage die and materials of unarmed and monk-weapon Strikes
    // Custom weapon options (dice steps, extra damage, extra traits, proficiency) only apply to real weapons, so the
    // Strike line, the breakdown and the dice box all read the effective weapon
    // Bestial Rage forbids weapons. Keep other unarmed attacks and grey inventory cards.
    const usable = isBestialRageActive(character)
        ? all.filter(i => i.weaponData.category === 'unarmed' || ('grantedInactive' in i && i.grantedInactive))
        : all;
    return usable.map(i => {
        const monk = applyMonkStrikeAlterations(i.weaponData, character);
        const itemRunes = (i as { runes?: WeaponRunes }).runes;
        // The runes an ItemAlteration gives this Strike (lotto F2), merged with the real ones by max, never summed
        // The runes already RESOLVED first (the handwraps' for an unarmed Strike: resolveUnarmedRunes), then raised by the virtual ones entry by entry (property runes kept):
        // merging before would make an own-rune object that hides the handwraps
        // (for every entry, as the Strike line did before: a wielded weapon of the unarmed category, Bloodknuckles, takes the handwraps' runes too)
        const resolved = resolveUnarmedRunes(character, monk, itemRunes);
        // The tag the sheet gives to the Strikes of the barbarian's instinct (Bestial Rage's jaws and claws: Berserker's Cloak reads `instinct-unarmed-strike`), lotto H6
        const runeTags: ReadonlySet<string> = isAnimalInstinctStrike(monk.id) ? new Set([INSTINCT_UNARMED_STRIKE_TAG]) : new Set<string>();
        const virtualRunes = strikeFacts && runeRules.length > 0
            ? strikeAlterationRunes(monk, monk.ruleSlug ?? foundrySlug(monk.name), runeTags, runeRules, strikeFacts, { handsHeld: i.isTwoHanded ? 2 : 1 })
            : undefined;
        // Core Cannon: the potency rune picked on the effect (coreCannonRune.ts), by max with the rest
        const cannonPotency = isCoreCannonStrike(monk) ? coreCannonPotency(character) : 0;
        // The effects on the weapon the player picked (weaponChoiceEffects.ts): this inventory entry, or every unarmed Strike for the Handwraps
        const effectTarget = {
            instanceId: i.isFist || i.isGranted ? undefined : (i as { instanceId?: string }).instanceId,
            unarmed: monk.category === 'unarmed',
            damageType: monk.damageType,
            traits: monk.traits ?? [],
            propertyRunes: resolved?.propertyRunes ?? [],
            strikeId: monk.id,
            group: monk.group,
        };
        const effectRunes = getWeaponEffectRunes(character, effectTarget);
        const runes = virtualRunes || cannonPotency > 0 || effectRunes.potency > 0 || effectRunes.striking > 0
            ? withVirtualRunes(resolved, { potency: Math.max(virtualRunes?.potency ?? 0, cannonPotency, effectRunes.potency), striking: Math.max(virtualRunes?.striking ?? 0, effectRunes.striking) }) as WeaponRunes | undefined
            : resolved;
        // A rune on the weapon makes it magical
        // (a bomb has no runes: what is saved on it does not make it magical, isMagicalByRunes)
        const magical = isMagicalByRunes(monk, runes);
        // The inventory entry of the Strike (a designated weapon is matched by it) and the tag the sheet knows it has (Pristine Weapon reads `verdant-weapon`)
        const instanceId = (i as { instanceId?: string }).instanceId;
        const tags = instanceId === VERDANT_WEAPON_INSTANCE ? new Set(['verdant-weapon']) : undefined;
        const ruleCtx = { magical, deityFavoredIds, ...(instanceId ? { instanceId } : {}), ...(tags ? { tags } : {}), ...(i.isShieldBash && character.equippedShieldInstanceId ? { shieldInstanceId: character.equippedShieldInstanceId } : {}) };
        const withProperties = strikeFacts ? applyStrikeRuleProperties(monk, strikeRules, strikeFacts, ruleCtx) : monk;
        // The traits of the ItemAlteration rules go last: a trait another rule gave (magical, finesse) is there for a predicate that reads it; the Fist is the one `itemId` names
        const ruled = strikeFacts ? applyStrikeAlterationTraits(withProperties, alterationRules, strikeFacts, { ...ruleCtx, handsHeld: i.isTwoHanded ? 2 : 1, ...(i.id === FIST_WEAPON_ID && i.isFist && !i.isGranted ? { isFist: true } : {}) }) : withProperties;
        // The ammunition LOADED in this weapon (its card's choice) gives its own traits / materials / runes to this Strike only (loadedAmmo.ts)
        const altered = !i.isFist && !i.isGranted && instanceId ? applyLoadedAmmo(character, ruled, instanceId) : ruled;
        const customization = (i as { customization?: WeaponCustomization }).customization;
        // Agile Shield Grip: the agile trait last, decided on the final die (after the custom dice steps)
        const effective = i.isFist || i.isGranted ? altered : applyWeaponCustomOptions(altered, customization);
        // The weapon data of a wielded weapon carries its inventory entry (instanceId): the proficiency readers that take the weapon (MAP, Spirit Striking, range rules,
        // the Commander's / Privateer's critical specialization, the damage specialization) then find a designated weapon's familiarity without a second argument
        const withEntry = instanceId && !i.isFist && !i.isGranted ? { ...effective, instanceId } : effective;
        // `runes` are the FINAL ones (handwraps, Animal Strength, virtual runes): `runesResolved` tells the readers (getStrikeLine, buildWeaponStrikeView) not to resolve them again
        const { weaponData, ruleExtraDamage } = applyWeaponEffects(character, applyAgileShieldGripTrait(withEntry, character), effectTarget, runes,
            (i as { ruleExtraDamage?: RuleExtraDamage }).ruleExtraDamage);
        const extra = ruleExtraDamage ?? (i as { ruleExtraDamage?: RuleExtraDamage }).ruleExtraDamage;
        const dealt = extra && suppressesFire(character, runes) ? extra.filter(d => d.damageType !== 'fire') : extra;
        return { ...i, runes, runesResolved: true as const, weaponData, ...(extra ? { ruleExtraDamage: dealt } : {}) };
    });
}

type RuleExtraDamage = Array<{ id: string; amount: string; damageType: string }>;

/**
 * The active effects on the picked weapon (weaponChoiceEffects.ts), on a Strike whose runes are final: a damage type they give (Herald's Weapon: spirit) and their
 * attack / damage bonuses travel with the weapon (`effectBuffs`); the extra damage of every hit joins the rules' extra damage of the entry (derived, never stored).
 * For the weapon card and the preview of its options.
 */
export function applyWeaponEffects(
    character: Character, weapon: LoadedWeapon, target: WeaponEffectTarget, runes: WeaponRunes | undefined, own?: RuleExtraDamage,
): { weaponData: LoadedWeapon; ruleExtraDamage?: RuleExtraDamage } {
    const striking = getStrikingDice(character, weapon, runes?.strikingRune);
    const effects = getWeaponEffectStrikeData(character, target, {
        // `@weapon.system.damage.dice`: the dice of this Strike (its own plus the striking rune's)
        damageDice: countStrikeRuleDice(weapon, striking),
        strikingBonus: striking,
        potency: runes?.potencyRune ?? 0,
    });
    // Traits, materials and critical specialization (Weapon Surge, Precious Gleam, Celestial Armaments); the sheet answers `blood-and-spirit:holy`
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    const properties = getWeaponEffectProperties(character, target, atom => {
        facts ??= buildSheetFacts(character);
        const at = atom.indexOf(':');
        return facts.rollOptions.has(atom) || (at > 0 && facts.choiceOptions[atom.slice(0, at)] === atom.slice(at + 1));
    });
    const traits = properties.traits.filter(t => !weapon.traits.includes(t));
    const materials = properties.materials.filter(m => !(weapon.materials ?? []).includes(m));
    const notes = getWeaponEffectNotes(character, target);
    // What the weapon's own rules add to its attack rolls (Caress of the Great Serpent, Dragon's Crest) goes with the effects' bonuses: this Strike only
    const buffs = [...effects.buffs, ...weaponOwnAttackBuffs(weapon, getEffectiveToggles(character))];
    const changed = effects.damageType !== undefined || buffs.length > 0 || traits.length > 0 || materials.length > 0 || properties.critSpec || effects.dieStep === true || notes.length > 0;
    const weaponData: LoadedWeapon = changed
        ? {
            // Mutate Weapon: one die step (die size increases do not stack: weaponDie.ts)
            ...(effects.dieStep ? increaseWeaponDie(weapon) : weapon),
            ...(notes.length ? { effectNotes: [...(weapon.effectNotes ?? []), ...notes] } : {}),
            ...(effects.damageType ? { damageType: effects.damageType } : {}),
            ...(buffs.length ? { effectBuffs: buffs } : {}),
            ...(traits.length ? { traits: [...weapon.traits, ...traits] } : {}),
            ...(materials.length ? { materials: [...(weapon.materials ?? []), ...materials] } : {}),
            ...(properties.critSpec ? { effectCritSpec: true } : {}),
        }
        : weapon;
    return { weaponData, ...(effects.extraDamage.length ? { ruleExtraDamage: [...(own ?? []), ...effects.extraDamage.map((e, n) => ({ id: `effect-${n}`, ...e }))] } : {}) };
}

export type EquippedStrikeItem = ReturnType<typeof getEquippedStrikeItems>[number];

/** The pieces of the UI the Strike line needs: the language and its dictionary lookup (`t` returns the key when missing). */
export interface StrikeContext {
    language: 'en' | 'it';
    t: (key: string) => string;
}

const localName = (entity: { name: string; nameIt?: string }, language: 'en' | 'it'): string =>
    language === 'it' && entity.nameIt ? entity.nameIt : entity.name;

export interface StrikeTraitBadge {
    key: string;
    label: string;
}

/** Identical resolved runes and naming on the card, in print and in the dice box. */
export function strikeDisplayName(item: EquippedStrikeItem, weaponRunes: WeaponRunes | undefined, { language, t }: StrikeContext) {
    const base = localName(item.weaponData, language);
    if (item.isGranted || item.isShieldBash) return base;
    if (item.isFist) return t('weapons.fist') || 'Fist';
    const customization = (item as { customization?: WeaponCustomization }).customization;
    return customization?.customName || getEnhancedWeaponName(base, weaponRunesBeyondBase(item.id, weaponRunes), customization, { language });
}

/**
 * Everything the Weapons panel shows on a Strike line, computed once: the panel renders it and the print sheet reads it.
 * Same order of operations as the former inline code of the panel (runes -> traits -> MAP -> attack -> damage -> crit spec).
 */
export function getStrikeLine(character: Character, item: EquippedStrikeItem, ctx: StrikeContext) {
    const { language, t } = ctx;
    const weapon = item.weaponData;
    const isTwoHanded = item.isTwoHanded;
    const weaponCustomization = (item as { customization?: WeaponCustomization }).customization;
    const strikeTraits = getStrikeTraits(weapon.traits, character, weapon, { hands: isTwoHanded ? 2 : 1, improvised: weaponCustomization?.improvised });

    // Cast runes and customization to weapon-specific types
    const itemRunes = (item as { runes?: WeaponRunes }).runes;
    // A bomb has no runes at all (Player Core / GM Core: «As consumables, bombs can't have runes etched onto them»): what is saved on the entry does nothing
    const weaponRunes = withoutBombRunes(weapon, applySpellheartRunes(character, item, applyBlessedArmamentRune(character, item, (item as { runesResolved?: boolean }).runesResolved ? itemRunes : resolveUnarmedRunes(character, weapon, itemRunes))));

    // The 1H/2H button: for a weapon whose grip changes the die (two-hand / jousting). A two-handed weapon without a jousting trait is always in two hands
    // (the saved one-hand grip is ignored in getEquippedStrikeItems), so it has no button
    const hasTwoHand = hasTwoHandTrait(weapon, character);

    // MAP values for display
    const isAgile = strikeTraits.includes('agile');
    const mapValues = calculateMAP(isAgile, getPassiveMapStep(character, strikeTraits));
    // An inactive granted weapon (source gone invalid) has no attack: nothing is calculated and the roll button stays off
    const inactive = !!(item as { grantedInactive?: boolean }).grantedInactive;
    const baseAttackBonus = inactive ? 0 : getStrikeAttackBonus(character, weapon, 0, weaponRunes, item as EquippedItem);
    const attackWithMAP = inactive ? '—' : formatAttackWithMAP(baseAttackBonus, mapValues);

    // Custom name if set, otherwise the enhanced name with runes and materials. The Strike's FINAL runes (handwraps, virtual, Blessed Armament),
    // minus a specific item's built-in ones: they are already part of its name («Spellcutter», as getEquippedWeaponDisplayName writes it)
    const displayName = strikeDisplayName(item, weaponRunes, ctx);
    const alloyNames = weapon.innovationMaterials?.length
        ? ` (${weapon.innovationMaterials.map(m => (language === 'it' ? ({ 'cold-iron': 'ferro freddo', silver: 'argento' } as Record<string, string>) : ({ 'cold-iron': 'cold iron', silver: 'silver' } as Record<string, string>))[m] || m).join(' + ')})`
        : '';

    const traitTr = (base: string) => {
        const key = `traits.${base}`;
        const v = t(key);
        if (v && v !== key) return v;
        return language === 'it' ? traitNameIt(base) : undefined;
    };
    const customSlugs = (weapon as { customTraitSlugs?: string[] }).customTraitSlugs ?? [];
    const customLabels = (weapon as { customTraitLabels?: string[] }).customTraitLabels ?? [];
    const traitBadges: StrikeTraitBadge[] = [
        // Keep the user's wording unless Compliant Gold replaced this reach with a longer one.
        ...customLabels.filter(label => {
            const slug = customTraitId(label);
            return !slug || !/^reach(?:-\d+)?$/.test(slug) || strikeTraits.includes(slug);
        }).map(label => ({ key: `custom-${label}`, label })),
        ...strikeTraits.filter((trait: string) => !customSlugs.includes(trait)).map((trait: string) => ({ key: trait, label: strikeTraitText(trait, language, t, traitTr) })),
        ...(weapon.materials || []).map((m: string) => ({ key: `mat-${m}`, label: t(`materials.${m === 'cold-iron' ? 'coldIron' : m}`) })),
        // Property runes a rule gives (Ghost Dedication: ghost touch): not etched on the weapon, so not in its name; shown like the materials
        ...(weapon.ruleRunes || []).map((r: string) => ({ key: `rune-${r}`, label: (language === 'it' ? PROPERTY_RUNES[r]?.nameIt : undefined) ?? PROPERTY_RUNES[r]?.name ?? r })),
    ];

    // Damage: handwraps runes for unarmed (same as the roll handlers)
    // The elemental runes the player switched on FOR THIS weapon (conditionalDamage.ts)
    const activeConditionalDamage = activeRunesOf(character.activeConditionalDamage, itemKey(item));
    const damageBreakdown = calculateDamageBreakdown(character, weapon, isTwoHanded, { ...item, runes: weaponRunes }, activeConditionalDamage);
    const damageText = localizeSpellDamage(formatDamageInline(damageBreakdown, activeConditionalDamage), language);

    // Critical specialization: the effect text (shown when a source grants it) and the "enabled" flag
    const customCritSpec = (weaponCustomization as WeaponCustomization | undefined)?.criticalSpecialization;
    // Granted by a feat/heritage/background rule (Weapon Familiarity, Archer Dedication...): read from its Foundry predicate against THIS weapon
    const instanceId = (item as { instanceId?: string }).instanceId;
    const predicateWeapon = buildPredicateWeapon(character, weapon, weaponCustomization as WeaponCustomization | undefined, instanceId);
    // A weapon that takes another group's effect (Spike Launcher: the bow's, not the firearm's) shows that one
    const critSpecGroup = getAlternateCritSpecGroup(character, predicateWeapon) ?? weapon.group;
    const grantedCritSpec = !!getWeaponCritSpec(critSpecGroup, language) && hasGrantedCriticalSpecialization(character, predicateWeapon);
    const critSpecEffect = (grantedCritSpec || isRangerPreyCritSpecOn(character) || hasBrutalityCritSpec(character, weapon) || hasMilitaryExpertiseCritSpec(character, weapon) || hasBlessedArmamentCritSpec(character, item) || isBardCompositionOn(character) || isUnderseaPrivateerCritSpecOn(character, weapon) || hasInnovationCritSpec(character, weapon) || weapon.effectCritSpec || customCritSpec)
        // A grievous weapon (etched, or through Blessed Armament: the resolved runes) has its own numbers
        ? getWeaponCritSpec(critSpecGroup, language, weaponRunes?.propertyRunes?.includes('grievous')) || null
        : null;
    const critSpecEnabled = !!(grantedCritSpec || weapon.effectCritSpec || customCritSpec ||hasAutoCriticalSpecialization(character, weapon) || hasMilitaryExpertiseCritSpec(character, weapon) || hasInnovationCritSpec(character, weapon));

    // Jousting weapons: the one-hand grip is the rider's (Player Core: "while mounted, you can wield the weapon in one hand"). The sheet has no mounted
    // state, so the grip stays the player's declaration and the button and the card say it plainly
    const joustingGrip = hasJoustingTrait(strikeTraits);
    const gripTitle = joustingGrip ? t('weapons.joustingGrip') : (t('weapons.twoHandToggle') || 'Two-Hand Mode');
    const gripNote = joustingGrip && !isTwoHanded ? t('weapons.joustingOneHandNote') : undefined;

    return {
        weapon,
        isTwoHanded,
        weaponRunes,
        /** Unarmed weapon with runes of its own AND invested handwraps: two pairs of gloves, one rune set holds (the card shows a note) */
        secondGloves: hasSecondGlovePair(character, weapon),
        weaponCustomization,
        strikeTraits,
        hasTwoHand,
        gripTitle,
        gripNote,
        isAgile,
        mapValues,
        inactive,
        baseAttackBonus,
        attackWithMAP,
        displayName,
        alloyNames,
        traitBadges,
        damageBreakdown,
        damageText,
        hitEffect: weapon.id === SPIDER_WEB_ID ? (language === 'it' ? weapon.descriptionIt : weapon.description) : undefined,
        critSpecEffect,
        critSpecEnabled,
        /** Reach in feet of a melee Strike (size, Jotun's Heart, the reach trait); null for a Strike with a range increment (strikeReach.ts) */
        reachFt: getStrikeReach(character, { ...weapon, instanceId: (item as { instanceId?: string }).instanceId }, strikeTraits),
    };
}
