/**
 * «Munizione caricata» (lotto D8): the ammunition whose own `AdjustStrike` rules change the Strike (Awakened Adamantine / Cold Iron / Silver Shot: a high-grade bullet of
 * that metal; Ghost Ammunition: «has the benefits of the Ghost Touch property rune») applies to the Strike of the weapon it is LOADED in, never to every Strike and never
 * always on: the player picks it on the weapon's card (a select of the compatible ammunition in the inventory). The pick is `Character.loadedAmmo[weapon instanceId] =
 * ammo instanceId`; a pick whose object is gone does nothing and stays saved.
 *
 * Designed to be read by the persistent damage of ammunition (lotto D5, group 5: Bane, Corrosive, Elemental... ammunition): `getLoadedAmmo(character, weaponInstanceId)`
 * returns the loaded entry with its catalog data, so that lot reads the ammunition's own rules from the same place. The persistent damage is NOT implemented here.
 *
 * Compatibility (the data has no weapon <-> ammunition link beyond a few base items): a launcher is a weapon of the bow, crossbow, sling or firearm group with a range.
 * The ammunition's description says its kind («Ammunition round»: Awakened shots are firearm rounds; «Ammunition any»: Ghost Ammunition goes in any launcher).
 */
import type { Character, EquippedItem } from '../types/character';
import { getGear, getWeapons, type LoadedGear, type LoadedWeapon } from '../data/pf2e-loader';
import { evaluateSheetPredicate, buildSheetFacts } from './activeRules';
import { getWeaponOwnRuleModifiers, isWeaponOwnDamageRule, predicateConditions } from './weaponOwnRules';
import type { OptionalRollModifier } from './situationalEffects';
import { definitionAtoms, isOwnItemAtom, strikePropertyKind, strikeRuneId } from './strikePropertyRules';

export interface LoadedAmmoProperties { traits: string[]; materials: string[]; runes: string[] }

const LAUNCHER_GROUPS = new Set(['bow', 'crossbow', 'sling', 'firearm']);

/** A weapon that fires ammunition: a launcher group with a range increment (a thrown dart is not loaded) */
export function isLauncher(weapon: Pick<LoadedWeapon, 'group' | 'range'>): boolean {
    return (weapon.range ?? 0) > 0 && LAUNCHER_GROUPS.has(String(weapon.group ?? '').toLowerCase());
}

/** The own `AdjustStrike` rules of an ammunition item (trait, material, rune `add`), the ones that change the Strike it is loaded in */
function ammoRules(gear: LoadedGear): Array<Record<string, unknown>> {
    return ((gear.rules ?? []) as Array<Record<string, unknown>>).filter(r => strikePropertyKind(r) !== undefined && definitionAtoms(r).some(isOwnItemAtom));
}

/** The own damage rules of an ammunition (`{item|id}-ranged-damage`: Elemental Ammunition's persistent dice, Gravebane's 1d10 vitality, Rhino Shot's 2d6 force...), offered as ticks of the Strike it is loaded in */
export function ammoDamageRules(gear: LoadedGear): Array<Record<string, unknown>> {
    // The extra weapon dice (Magnetic Shot) have ONE reader, `ammoExtraDice` (applyLoadedAmmo): never also a tick, whatever the filter of the own-damage rules accepts
    return ((gear.rules ?? []) as Array<Record<string, unknown>>).filter(r => isWeaponOwnDamageRule(r) && !isAmmoExtraDiceRule(r));
}

type AmmoRule = Record<string, unknown>;
const OWN_AMMO_ITEM_IDS: readonly unknown[] = ['{item|id}', '{item|_id}'];
const selectorList = (rule: AmmoRule): unknown[] => [rule.selector, ...(Array.isArray(rule.selectors) ? rule.selectors : [rule.selectors])].flat();

/**
 * Lotto H6 (Magnetic Shot, Lesser / Moderate / Greater): the rules of an ammunition that change the Strike it is loaded in beyond `AdjustStrike`:
 *  - an `ItemAlteration` that ADDS a trait to its own item (`deadly-d8` / `d10` / `d12`): the loaded shot gives the Strike that trait;
 *  - a `DamageDice` on `{item|id}-ranged-damage` with a number of dice and NO die (not `dieSize`, no damage type, no category, no predicate): «two additional weapon damage dice»,
 *    the dice of the Strike's own die, added to the Strike itself (never a tick: they come with the activation);
 *  - a `FlatModifier` on `{item|_id}-attack` (+1 / +2 circumstance against a target of metal): a tick of the attack roll, confirmed by the target's trait.
 * Loading the shot on the weapon's card is the activation (the player picks it when they use it, as with the other loaded ammunition).
 */
export function isAmmoTraitRule(rule: AmmoRule): boolean {
    return rule.key === 'ItemAlteration' && rule.property === 'traits' && rule.mode === 'add' && OWN_AMMO_ITEM_IDS.includes(rule.itemId)
        && (rule.itemType === undefined || rule.itemType === 'weapon') && typeof rule.value === 'string' && rule.value !== '' && !rule.value.includes('{') && rule.predicate === undefined;
}
export function isAmmoExtraDiceRule(rule: AmmoRule): boolean {
    return rule.key === 'DamageDice' && selectorList(rule).includes('{item|id}-ranged-damage') && typeof rule.diceNumber === 'number' && rule.diceNumber >= 1
        && rule.dieSize === undefined && rule.diceSize === undefined && rule.damageType === undefined && rule.category === undefined && rule.predicate === undefined && !rule.override;
}
export function isAmmoAttackRule(rule: AmmoRule): boolean {
    return rule.key === 'FlatModifier' && typeof rule.value === 'number' && rule.value !== 0 && selectorList(rule).some(s => s === '{item|_id}-attack' || s === '{item|id}-attack');
}
const ammoOwnRules = (gear: LoadedGear): AmmoRule[] => ((gear.rules ?? []) as AmmoRule[]).filter(r => isAmmoTraitRule(r) || isAmmoExtraDiceRule(r) || isAmmoAttackRule(r));
/** Is this gear an ammunition that gives the Strike traits, extra weapon dice or an attack bonus (also what the rule-coverage audit asks) */
export function isStrikeBoostAmmo(gear: LoadedGear): boolean {
    return ammoOwnRules(gear).length > 0;
}

/** An ammunition that changes the damage type of the Strike (`DamageDice` override on its own `{item|id}-ranged-damage`: Ooze Ammunition); also what the rule-coverage audit asks */
export function isTypeOverrideAmmo(gear: LoadedGear): boolean {
    return ammoTypeOverrideRules(gear).length > 0;
}

function ammoTypeOverrideRules(gear: LoadedGear): Array<Record<string, unknown>> {
    return ((gear.rules ?? []) as Array<Record<string, unknown>>).filter(r => r.key === 'DamageDice' && typeof (r.override as { damageType?: unknown } | undefined)?.damageType === 'string');
}

/** Is this gear an ammunition whose own rules change the Strike it is loaded in? (also what the rule-coverage audit asks) */
export function isStrikeAmmo(gear: LoadedGear): boolean {
    return ammoRules(gear).length > 0;
}

/**
 * The kind of weapon an ammunition goes in, from the «Ammunition <kind>» line its description starts with (Player Core / Guns & Gears: `Ammunition arrow`, `Ammunition bolt`,
 * `Ammunition round` = a firearm round, `Ammunition any` = any launcher). Awakened Adamantine / Cold Iron / Silver Shot say «Ammunition round» (firearm rounds: not a sling);
 * Ghost Ammunition says «Ammunition any». Without that line the name decides (a «shot» or bullet is a firearm round).
 */
export function ammoLauncherGroups(gear: Pick<LoadedGear, 'name' | 'description' | 'rawDescription'>): ReadonlySet<string> | 'any' {
    const text = `${gear.rawDescription ?? ''} ${gear.description ?? ''}`.replace(/<[^>]+>/g, ' ');
    const kind = /\bAmmunition\s+(any|round|arrow|bolt|stone|bullet|dart)\b/i.exec(text)?.[1]?.toLowerCase();
    switch (kind) {
        case 'any': return 'any';
        case 'round': return new Set(['firearm']);
        case 'arrow': return new Set(['bow']);
        case 'bolt': return new Set(['crossbow']);
        case 'stone':
        case 'bullet': return new Set(['sling']);
        default: return /\b(shot|round|rounds)\b/i.test(gear.name) ? new Set(['firearm']) : /\bbullets?\b/i.test(gear.name) ? new Set(['sling']) : 'any';
    }
}

/** Can this ammunition be loaded in this launcher? By the kind its description states (round = firearm, any = every launcher) */
export function ammoFitsLauncher(gear: Pick<LoadedGear, 'name' | 'description' | 'rawDescription'>, weapon: Pick<LoadedWeapon, 'group' | 'range'>): boolean {
    if (!isLauncher(weapon)) return false;
    const groups = ammoLauncherGroups(gear);
    return groups === 'any' || groups.has(String(weapon.group ?? '').toLowerCase());
}

/** The inventory entries of the character that are ammunition with rules for the Strike, with their catalog data */
export function ownedStrikeAmmo(character: Pick<Character, 'equipment'>): Array<{ entry: EquippedItem; gear: LoadedGear }> {
    const catalog = getGear();
    const out: Array<{ entry: EquippedItem; gear: LoadedGear }> = [];
    for (const entry of character.equipment ?? []) {
        if (!entry.instanceId || (entry.quantity ?? 1) < 1) continue;
        const gear = catalog.find(g => g.id === entry.id);
        if (gear && (ammoRules(gear).length > 0 || ammoDamageRules(gear).length > 0 || ammoTypeOverrideRules(gear).length > 0 || ammoOwnRules(gear).length > 0)) out.push({ entry, gear });
    }
    return out;
}

/**
 * The damage ticks the loaded ammunition adds to the Strike (its own `{item|id}-ranged-damage` rules: dice and persistent dice, never always on: they come with the
 * ammunition's activation or depend on the target). Empty when nothing fitting is loaded.
 */
export function getLoadedAmmoDamageModifiers(character: Character, weaponInstanceId: string | undefined, weapon: Pick<LoadedWeapon, 'group' | 'range'>, toggles: ReadonlySet<string> = new Set()): OptionalRollModifier[] {
    const loaded = getLoadedAmmo(character, weaponInstanceId);
    if (!loaded || !ammoFitsLauncher(loaded.gear, weapon) || ammoDamageRules(loaded.gear).length === 0) return [];
    return getWeaponOwnRuleModifiers({ id: loaded.gear.id, name: loaded.gear.name, rules: ammoDamageRules(loaded.gear) }, toggles);
}

/**
 * The attack ticks of the loaded ammunition (Magnetic Shot: +1 / +1 / +2 circumstance against a target that is made of metal or wears metal armor): never always on,
 * the target's trait is the player's confirmation (`target:trait:metal`). Empty when nothing fitting is loaded.
 */
export function getLoadedAmmoAttackModifiers(character: Character, weaponInstanceId: string | undefined, weapon: Pick<LoadedWeapon, 'group' | 'range'>): OptionalRollModifier[] {
    const loaded = getLoadedAmmo(character, weaponInstanceId);
    if (!loaded || !ammoFitsLauncher(loaded.gear, weapon)) return [];
    const out: OptionalRollModifier[] = [];
    ((loaded.gear.rules ?? []) as AmmoRule[]).forEach((rule, i) => {
        if (!isAmmoAttackRule(rule)) return;
        out.push({
            id: `ammo-attack:${loaded.gear.id}:${i}`, name: loaded.gear.name, source: loaded.gear.name,
            ...(loaded.gear.nameIt ? { nameIt: loaded.gear.nameIt, sourceIt: loaded.gear.nameIt } : {}), bonus: rule.value as number,
            bonusType: typeof rule.type === 'string' ? rule.type : 'untyped', selectors: ['attack'], conditions: predicateConditions(rule.predicate),
        });
    });
    return out;
}

/** The extra weapon damage dice the loaded ammunition adds to the Strike (Magnetic Shot: 2 / 3 / 4); 0 when nothing fitting is loaded */
export function getLoadedAmmoExtraDice(character: Character, weaponInstanceId: string | undefined, weapon: Pick<LoadedWeapon, 'group' | 'range'>): number {
    const loaded = getLoadedAmmo(character, weaponInstanceId);
    if (!loaded || !ammoFitsLauncher(loaded.gear, weapon)) return 0;
    return ((loaded.gear.rules ?? []) as AmmoRule[]).filter(isAmmoExtraDiceRule).reduce((n, r) => n + (r.diceNumber as number), 0);
}

/** The ammunition of the inventory that can be loaded in this launcher (instanceIds, in inventory order) */
export function compatibleAmmoOptions(character: Pick<Character, 'equipment'>, weapon: Pick<LoadedWeapon, 'group' | 'range'>): string[] {
    return ownedStrikeAmmo(character).filter(a => ammoFitsLauncher(a.gear, weapon)).map(a => a.entry.instanceId!);
}

/** The ammunition loaded in the weapon `weaponInstanceId` when it is still in the inventory (with quantity left), or undefined */
export function getLoadedAmmo(character: Pick<Character, 'equipment' | 'loadedAmmo'>, weaponInstanceId: string | undefined): { entry: EquippedItem; gear: LoadedGear } | undefined {
    const pick = weaponInstanceId ? character.loadedAmmo?.[weaponInstanceId] : undefined;
    return pick ? ownedStrikeAmmo(character).find(a => a.entry.instanceId === pick) : undefined;
}

/** What the loaded ammunition gives the Strike (traits, materials, property runes of its own `AdjustStrike` rules whose predicate holds); empty when nothing is loaded */
export function getLoadedAmmoProperties(character: Character, weaponInstanceId: string | undefined, weapon: Pick<LoadedWeapon, 'group' | 'range'>): LoadedAmmoProperties {
    const out: LoadedAmmoProperties = { traits: [], materials: [], runes: [] };
    const loaded = getLoadedAmmo(character, weaponInstanceId);
    // The pick is checked against the weapon too: an ammunition that does not fit the launcher (the weapon was swapped under the same pick) gives nothing
    if (!loaded || !ammoFitsLauncher(loaded.gear, weapon)) return out;
    const facts = buildSheetFacts(character);
    for (const rule of ammoRules(loaded.gear)) {
        const value = rule.value;
        if (typeof value !== 'string' || value === '' || value.includes('{')) continue;
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const kind = strikePropertyKind(rule);
        if (kind === 'trait') out.traits.push(value);
        else if (kind === 'material') out.materials.push(value);
        else if (kind === 'rune') { const id = strikeRuneId(value); if (id) out.runes.push(id); }
    }
    // The traits the shot adds to its own item (Magnetic Shot's deadly die)
    for (const rule of (loaded.gear.rules ?? []) as AmmoRule[]) if (isAmmoTraitRule(rule)) out.traits.push(rule.value as string);
    return out;
}

/**
 * The damage type the loaded ammunition sets for the Strike (`DamageDice` `override: { damageType }` on its own `{item|id}-ranged-damage`): Ooze Ammunition, «it deals acid damage
 * instead of its normal damage type». Undefined when nothing is loaded or the ammunition does not change it.
 */
export function getLoadedAmmoDamageType(character: Character, weaponInstanceId: string | undefined, weapon: Pick<LoadedWeapon, 'group' | 'range'>): string | undefined {
    const loaded = getLoadedAmmo(character, weaponInstanceId);
    if (!loaded || !ammoFitsLauncher(loaded.gear, weapon)) return undefined;
    const facts = buildSheetFacts(character);
    let type: string | undefined;
    for (const rule of (loaded.gear.rules ?? []) as Array<Record<string, unknown>>) {
        const o = rule.override as { damageType?: unknown } | undefined;
        if (rule.key !== 'DamageDice' || typeof o?.damageType !== 'string' || o.damageType === '' || o.damageType.includes('{')) continue;
        if (![rule.selector, ...(Array.isArray(rule.selector) ? rule.selector : [])].includes('{item|id}-ranged-damage')) continue;
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        type = o.damageType;
    }
    return type;
}

/** The Strike with the properties of its loaded ammunition added (the weapon itself is not changed: only this Strike's traits, materials and rule runes) */
export function applyLoadedAmmo(character: Character, strike: LoadedWeapon, weaponInstanceId: string | undefined): LoadedWeapon {
    const type = getLoadedAmmoDamageType(character, weaponInstanceId, strike);
    if (type && type !== strike.damageType) return applyLoadedAmmo(character, { ...strike, damageType: type }, weaponInstanceId);
    const added = getLoadedAmmoProperties(character, weaponInstanceId, strike);
    // A trait with a die (deadly-d8, fatal-d10) the Strike already has in another size keeps the LARGER die, never both (Foundry `addOrUpgradeTrait`)
    let merged = [...strike.traits];
    for (const t of added.traits) {
        const m = /^(.+)-d(\d+)$/.exec(t);
        if (!m) { if (!merged.includes(t)) merged.push(t); continue; }
        const same = merged.filter(x => new RegExp(`^${m[1]}-d\\d+$`).test(x));
        if (same.some(x => Number(x.split('-d')[1]) >= Number(m[2]))) continue;
        merged = [...merged.filter(x => !same.includes(x)), t];
    }
    const traitsChanged = merged.length !== strike.traits.length || merged.some((t, i) => t !== strike.traits[i]);
    const materials = added.materials.filter(m => !(strike.materials ?? []).includes(m));
    const runes = added.runes.filter(r => !(strike.ruleRunes ?? []).includes(r));
    // The extra weapon dice of the shot (Magnetic Shot): more dice of the weapon's own die
    const extraDice = getLoadedAmmoExtraDice(character, weaponInstanceId, strike);
    // A weapon with no die of its own (a blowgun: damage 1) has no weapon dice to add to. The Strike's `damage` stays as it is: the striking rune looks at it (getStrikingDice)
    const dice = extraDice > 0 && /^\d+d\d+$/.test(strike.damage);
    if (!traitsChanged && materials.length === 0 && runes.length === 0 && !dice) return strike;
    return {
        ...strike,
        ...(dice ? { ammoExtraDice: (strike.ammoExtraDice ?? 0) + extraDice } : {}),
        ...(traitsChanged ? { traits: merged } : {}),
        ...(materials.length > 0 ? { materials: [...(strike.materials ?? []), ...materials] } : {}),
        ...(runes.length > 0 ? { ruleRunes: [...(strike.ruleRunes ?? []), ...runes] } : {}),
    };
}

/** Load (or unload, with an empty value) the ammunition of a weapon; never touches the other weapons' picks */
export function setLoadedAmmo(character: Character, weaponInstanceId: string, ammoInstanceId: string): Character {
    const next = { ...(character.loadedAmmo ?? {}) };
    if (ammoInstanceId) next[weaponInstanceId] = ammoInstanceId; else delete next[weaponInstanceId];
    return { ...character, loadedAmmo: next };
}

/** Name of an ammunition option for the card's select (the quantity left is shown) */
export function ammoOptionLabel(character: Pick<Character, 'equipment'>, ammoInstanceId: string, language: 'en' | 'it'): string {
    const found = ownedStrikeAmmo(character).find(a => a.entry.instanceId === ammoInstanceId);
    if (!found) return '';
    const name = language === 'it' && found.gear.nameIt ? found.gear.nameIt : found.gear.name;
    const qty = found.entry.quantity ?? 1;
    return qty > 1 ? `${name} (×${qty})` : name;
}

/** The weapon catalog entry of an inventory weapon entry */
export function weaponOf(entry: EquippedItem): LoadedWeapon | undefined {
    return getWeapons().find(w => w.id === entry.id);
}
