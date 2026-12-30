/**
 * What the inventory shows about an item granted by a feat / heritage / background / ancestry (see grantedItems.ts):
 * the source's name, the level at which an inactive entry wakes up, and the confirmation asked before the player
 * sells or deletes it (as in Foundry, a granted item is given once: it does not come back).
 * Pure functions: the panels only render what these return.
 */

import { formatMessage } from './formatMessage';
import type { ArmorCustomization, ArmorRunes, Character, EquippedItem, ShieldCustomization, ShieldRunes, WeaponCustomization, WeaponRunes } from '../types';
import { getStrikingDiceBonus } from '../data/weaponRunes';
import { ancestries, backgrounds, getArmor, getFeatById, getHeritageById, getShields } from '../data';
import { isGrantedInventoryItem, isInactiveGrantedItem } from './grantedItems';
import { itemKey } from './equipmentInstance';
import { applyShieldItemMaterialStats, missingShieldMaterial } from './customMaterials';
import { getArmorPenalties } from './armorPenalties';
import { getCustomTraitLabels, getValidExtraDamage } from './weaponCustomOptions';

export interface GrantedSourceInfo {
    kind: string;
    id: string;
    name: string;
    nameIt?: string;
}

/** The source behind `item.grantedBy` (`<kind>:<id>`), or undefined for a hand-added item / an unknown source. */
export function getGrantedSource(item: Pick<EquippedItem, 'grantedBy'>): GrantedSourceInfo | undefined {
    if (!item.grantedBy) return undefined;
    const colon = item.grantedBy.indexOf(':');
    if (colon < 0) return undefined;
    const kind = item.grantedBy.slice(0, colon);
    const id = item.grantedBy.slice(colon + 1);
    let entity: { name: string; nameIt?: string } | undefined;
    if (kind === 'feat') entity = getFeatById(id);
    else if (kind === 'heritage') entity = getHeritageById(id);
    else if (kind === 'background') entity = backgrounds.find(b => b.id === id);
    else if (kind === 'ancestry') entity = ancestries.find(a => a.id === id);
    return entity ? { kind, id, name: entity.name, nameIt: entity.nameIt } : undefined;
}

/** Name of the source in the given language (the English name when there is no Italian one). */
export function grantedSourceName(item: Pick<EquippedItem, 'grantedBy'>, language: string): string | undefined {
    const source = getGrantedSource(item);
    if (!source) return undefined;
    return language === 'it' && source.nameIt ? source.nameIt : source.name;
}

/**
 * Level the source feat is taken at, when it is above the character's level (the case that makes an entry inactive
 * by level). Undefined for an entry inactive for another reason (an ancestry feat that is temporarily invalid) or active.
 */
export function grantedInactiveLevel(character: Pick<Character, 'feats' | 'level'>, item: Pick<EquippedItem, 'grantedBy' | 'grantedInactive'>): number | undefined {
    if (!isInactiveGrantedItem(item) || !item.grantedBy?.startsWith('feat:')) return undefined;
    const id = item.grantedBy.slice('feat:'.length);
    // feats-grezzo: cerca la voce sopra il livello che concede l'oggetto (etichetta «da livello N»): non decide un effetto
    const levels = (character.feats || [])
        .filter(f => (f.featId === id || getFeatById(f.featId)?.id === id || getFeatById(f.featId)?.rawId === id) && f.level > character.level)
        .map(f => f.level);
    return levels.length > 0 ? Math.min(...levels) : undefined;
}

/** What an inactive entry cannot do: equip, wield, wear, invest, take along in a statistic. */
export function isInactiveEntry(item: Pick<EquippedItem, 'grantedInactive'>): boolean {
    return isInactiveGrantedItem(item);
}

export type GrantedRemovalAction = 'sell' | 'delete';

/**
 * The confirmation text key for selling / deleting an entry, or undefined when none is needed (not a granted item).
 * The panels pass the key to `t()` and `confirm()` it before changing the character.
 */
export function grantedRemovalConfirmKey(item: Pick<EquippedItem, 'grantedBy'>, action: GrantedRemovalAction): string | undefined {
    if (!isGrantedInventoryItem(item)) return undefined;
    return action === 'sell' ? 'grantedItem.confirmSell' : 'grantedItem.confirmDelete';
}

/**
 * Asks before a granted entry is sold / deleted. Returns true when the action may go on (not a granted item, or
 * the player confirmed). `format` fills the `{item}` and `{source}` placeholders of the text.
 */
export function confirmGrantedRemoval<T extends Pick<EquippedItem, 'grantedBy' | 'name'>>(
    items: ReadonlyArray<T>,
    action: GrantedRemovalAction,
    t: (key: string) => string,
    ask: (message: string) => boolean,
    language: string,
    nameOf: (item: T) => string = i => i.name,
): boolean {
    const granted = items.filter(isGrantedInventoryItem);
    if (granted.length === 0) return true;
    const key = grantedRemovalConfirmKey(granted[0], action)!;
    const names = granted.map(i => {
        const source = grantedSourceName(i, language);
        return source ? `${nameOf(i)} (${source})` : nameOf(i);
    }).join(', ');
    return ask(formatMessage(t(key), { items: names }));
}

/**
 * Props for the wield / wear / equip buttons of an entry: disabled with an explanation while the entry is inactive
 * (granted by something below its level), nothing otherwise. `fallbackTitle` is the button's usual tooltip.
 */
export function inactiveUseButtonProps(
    item: Pick<EquippedItem, 'grantedInactive'> | undefined,
    t: (key: string) => string,
    fallbackTitle?: string,
): { disabled: boolean; title: string | undefined } {
    if (item && isInactiveGrantedItem(item)) return { disabled: true, title: t('grantedItem.inactiveCannotUse') };
    return { disabled: false, title: fallbackTitle };
}

function materialRank({ customization }: EquippedItem): number {
    if (!customization?.material || customization.material === 'none' || missingShieldMaterial(customization)) return 0;
    return { low: 1, standard: 2, high: 3 }[customization.materialGrade ?? 'standard'];
}

type ShieldStats = { hardness: number; maxHp: number };

// Without a sheet (inventory helpers), compare overrides against this shield's
// material. In the browser use the already calculated stats, including blessings.
function shieldValues(item: EquippedItem): ShieldStats {
    const shield = getShields().find(s => s.id === item.id);
    const base = applyShieldItemMaterialStats(shield ?? { hardness: 0, maxHp: 0 }, item);
    const custom = item.customization as ShieldCustomization | undefined;
    if ((item.runes as ShieldRunes | undefined)?.reinforcingRune) return base;
    return { hardness: custom?.hardnessOverride ?? base.hardness, maxHp: custom?.maxHPOverride ?? base.maxHp };
}

function extraDamage(custom: WeaponCustomization): number {
    return getValidExtraDamage(custom).reduce((sum, { parsed }) =>
        sum + (parsed.kind === 'flat' ? parsed.value : parsed.count * (parsed.size + 1) / 2), 0);
}

function hasLabel(custom: WeaponCustomization): boolean {
    return !!custom.customName?.trim() || getCustomTraitLabels(custom).length > 0;
}

// The two entries have the same item id. Compare numbers in their own units,
// without treating the mere presence of an override (especially zero) as a bonus.
function compareOptions(a: EquippedItem, b: EquippedItem, shieldA?: ShieldStats, shieldB?: ShieldStats): number {
    const left: ArmorCustomization & WeaponCustomization & ShieldCustomization = a.customization ?? {};
    const right: typeof left = b.customization ?? {};
    const ac = (right.bonusAC ?? 0) - (left.bonusAC ?? 0);
    if (ac) return ac;
    if (left.dexCapOverride !== right.dexCapOverride || left.speedPenaltyOverride !== right.speedPenaltyOverride
        || left.checkPenaltyOverride !== right.checkPenaltyOverride) {
        const armor = getArmor().find(item => item.id === a.id);
        const cap = armor?.dexCap ?? 99;
        const l = getArmorPenalties(0, armor, left);
        const r = getArmorPenalties(0, armor, right);
        const diff = (right.dexCapOverride ?? cap) - (left.dexCapOverride ?? cap)
            || r.baseSpeedPenalty - l.baseSpeedPenalty || r.baseCheckPenalty - l.baseCheckPenalty;
        if (diff) return diff;
    }
    if ((shieldA && shieldB) || left.hardnessOverride !== right.hardnessOverride || left.maxHPOverride !== right.maxHPOverride) {
        const l = shieldA ?? shieldValues(a);
        const r = shieldB ?? shieldValues(b);
        const diff = r.hardness - l.hardness || r.maxHp - l.maxHp;
        if (diff) return diff;
    }
    return Number(!!left.improvised) - Number(!!right.improvised)
        || (right.bonusAttack ?? 0) - (left.bonusAttack ?? 0)
        || (right.bonusDamage ?? 0) + extraDamage(right) - (left.bonusDamage ?? 0) - extraDamage(left)
        || (right.increaseDiceSteps ?? 0) - (left.increaseDiceSteps ?? 0)
        || Number(!!right.criticalSpecialization) - Number(!!left.criticalSpecialization)
        || Number(hasLabel(right)) - Number(hasLabel(left));
}

/** Default among otherwise equivalent copies. Leave ties in inventory order. */
export function compareCopyRunes(a: EquippedItem, b: EquippedItem, shieldA?: ShieldStats, shieldB?: ShieldStats): number {
    const left: ArmorRunes & WeaponRunes & ShieldRunes = a.runes ?? {};
    const right: ArmorRunes & WeaponRunes & ShieldRunes = b.runes ?? {};
    return (right.potencyRune ?? 0) - (left.potencyRune ?? 0)
        || (right.resilientRune ?? 0) - (left.resilientRune ?? 0)
        || (right.reinforcingRune ?? 0) - (left.reinforcingRune ?? 0)
        || getStrikingDiceBonus(right.strikingRune) - getStrikingDiceBonus(left.strikingRune)
        || (right.propertyRunes?.length ?? 0) - (left.propertyRunes?.length ?? 0)
        || materialRank(b) - materialRank(a)
        || compareOptions(a, b, shieldA, shieldB);
}

/**
 * Like `wieldExistingWeapon` (weaponInventory.ts) but never picks an inactive granted copy: with only an inactive
 * copy of the weapon in the inventory it returns undefined, so the caller adds a new copy instead of waking it up.
 */
export function wieldActiveWeaponCopy(equipment: EquippedItem[] | undefined, weaponId: string, hands: 1 | 2): EquippedItem[] | undefined {
    const list = equipment || [];
    const copies = list.filter(item => item.id === weaponId && !isInactiveGrantedItem(item));
    const target = copies.filter(item => !item.wielded).sort(compareCopyRunes)[0] ?? copies[0];
    if (!target) return undefined;
    return list.map(item => (item === target ? { ...item, wielded: { hands }, containerId: undefined } : item));
}

/**
 * Which inventory copy the Defense slot may equip for an armor / shield id: `blocked` when the only copies are
 * inactive granted entries. Keep the active copy already in use, then prefer runes among stowed copies.
 * The shield selector additionally checks damage and takes precedence over this default.
 */
export function pickEquippableCopy(equipment: EquippedItem[] | undefined, id: string, worn?: EquippedItem | null): { blocked: boolean; entryKey?: string } {
    const copies = (equipment || []).filter(item => item.id === id);
    const active = copies.filter(item => !isInactiveGrantedItem(item));
    if (copies.length > 0 && active.length === 0) return { blocked: true };
    if (copies.length < 2) return { blocked: false };
    const target = worn && active.includes(worn) ? worn : active.sort(compareCopyRunes)[0];
    return { blocked: false, entryKey: itemKey(target) };
}
