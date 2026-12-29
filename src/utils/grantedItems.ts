/**
 * Inventory items granted by feats, heritages, backgrounds and ancestries (Foundry `GrantItem` rules that point to
 * `Compendium.pf2e.equipment-srd`: Clan Pistol, Orc Warmask, Tengu Feather Fan, Tough Skin...).
 *
 * As in Foundry the item is granted ONCE when its source is added: `character.grantedItemLedger` records every
 * `<source>|<uuid>` pair already granted, so an item the player sold, used up or deleted never comes back, and one
 * the player already holds by hand is not duplicated. The entry carries `grantedBy` (the source key).
 * - Source below the character level, or temporarily invalid (an ancestry feat after an ancestry change): the entry
 *   stays with all its state (runes, invested, quantity, container, choices, instanceId) flagged `grantedInactive`;
 *   recalculation leaves inactive entries out (the same view trick as the invalid ancestry feats). Back at level, it is active again.
 * - Source really gone (feat removed, heritage / background / ancestry changed): the granted copy goes away (one copy
 *   only when its quantity was raised by hand). A personalized copy stays as personal property. The ledger
 *   remembers its instance so a returning source can reclaim that very copy, not another of the same kind.
 */

import type { Character, EquippedItem } from '../types';
import { getAncestryByName, getArmor, getFeatById, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, resolveSelectionRef, type RuleSourceKind } from './activeRules';
import { generateInstanceId, isInContainer } from './equipmentInstance';
import { equipArmorFromInventory, equipShieldFromInventory, replaceRemovedDefenseCopies, withShieldCurrentHp } from './defenseEquip';
import { activeEquipment } from './grantedItemsActive';
import { getEquippedShieldEntry } from './equippedDefense';
import { getHandsFree } from './handsFree';
import { getEffectiveWieldedHands } from './weaponGrip';
import { HELD_OBJECT_TOGGLE } from './situationalToggles';

export type GrantedItemKind = 'weapon' | 'armor' | 'shield' | 'gear';

interface ResolvedGrantedItem {
    kind: GrantedItemKind;
    id: string;
    name: string;
    bulk: number;
    isContainer?: boolean;
    capacity?: number;
    baseRunes?: EquippedItem['runes'];
}

export interface GrantedInventoryItem {
    /** `<source kind>:<source id>` of the feat / heritage / background that grants it */
    sourceKey: string;
    sourceName: string;
    /** Resolved uuid of the granted item */
    uuid: string;
    /** Key of the grant in `character.grantedItemLedger` */
    ledgerKey: string;
    item: ResolvedGrantedItem;
}

/** Rule sources whose GrantItem reaches the inventory (an item granting a part of itself — Pistol Wand's stock — is not a grant of the character). */
const GRANTING_SOURCES: ReadonlySet<RuleSourceKind> = new Set<RuleSourceKind>(['feat', 'heritage', 'background', 'ancestry']);

let itemIndex: { byName: Map<string, ResolvedGrantedItem>; byId: Map<string, ResolvedGrantedItem> } | undefined;

function buildItemIndex() {
    const byName = new Map<string, ResolvedGrantedItem>();
    const byId = new Map<string, ResolvedGrantedItem>();
    const add = (kind: GrantedItemKind, x: { id: string; name: string; bulk: number; isContainer?: boolean; capacity?: number; baseRunes?: unknown }) => {
        const r: ResolvedGrantedItem = { kind, id: x.id, name: x.name, bulk: x.bulk, ...(x.isContainer ? { isContainer: x.isContainer, capacity: x.capacity } : {}), ...(x.baseRunes ? { baseRunes: x.baseRunes as EquippedItem['runes'] } : {}) };
        byId.set(x.id, r);
        const key = x.name.toLowerCase();
        if (!byName.has(key)) byName.set(key, r);
    };
    getWeapons().forEach(w => add('weapon', w));
    getArmor().forEach(a => add('armor', a));
    getShields().forEach(s => add('shield', s));
    getGear().forEach(g => add('gear', g));
    return { byName, byId };
}

/** The equipment a `Compendium.pf2e.equipment-srd.Item.<name or _id>` uuid points to (undefined for anything else or an unknown item). */
export function resolveGrantedEquipment(uuid: string | undefined): ResolvedGrantedItem | undefined {
    if (!uuid || uuid.includes('{')) return undefined;
    const m = /^Compendium\.pf2e\.equipment-srd\.(?:Item\.)?(.+)$/.exec(uuid);
    if (!m) return undefined;
    itemIndex ??= buildItemIndex();
    return itemIndex.byId.get(m[1]) ?? itemIndex.byName.get(m[1].toLowerCase());
}

/** `self:level:N` (an atom of its own in Foundry, not read by the sheet's predicate evaluator) as a pair of comparisons on `self:level`. */
function withLevelAtoms(predicate: unknown): unknown {
    if (typeof predicate === 'string') {
        const m = /^self:level:(\d+)$/.exec(predicate);
        return m ? { and: [{ gte: ['self:level', Number(m[1])] }, { lte: ['self:level', Number(m[1])] }] } : predicate;
    }
    if (Array.isArray(predicate)) return predicate.map(withLevelAtoms);
    if (predicate && typeof predicate === 'object') return Object.fromEntries(Object.entries(predicate).map(([k, v]) => [k, withLevelAtoms(v)]));
    return predicate;
}

/**
 * Key of a granting source. A feat is keyed by its slug: the stored `featId` may be the Foundry `_id`, which
 * `migrateFeatIds` rewrites to the slug when the sheet is reopened, and the ledger / `grantedBy` must not change with it.
 */
function grantSourceKey(kind: string, id: string): string {
    return `${kind}:${kind === 'feat' ? getFeatById(id)?.id ?? id : id}`;
}

/** `feat:<rawId>` (and `feat:<rawId>|<uuid>`) rewritten to the slug form; any other key is returned as it is. */
function normalizeGrantKey(key: string): string {
    const m = /^feat:([^|]+)(\|.*)?$/.exec(key);
    return m ? `${grantSourceKey('feat', m[1])}${m[2] ?? ''}` : key;
}

/**
 * Items the GrantItem rules of the character's sources put in the inventory (feats at or below the character level,
 * heritage, background, ancestry). A rule's predicate is read at the level the source was taken at (Pilgrim's
 * Token: `self:level:1`): the grant is made once, it does not expire when the character levels.
 */
export function getGrantedInventoryItems(character: Character): GrantedInventoryItem[] {
    // No `equipment-srd` pre-filter on the raw uuid: a ChoiceSet reference (`{item|flags...rulesSelections.x}`) only shows its pack once resolved
    const rules = getActiveRules(character, ['GrantItem']).filter(r => GRANTING_SOURCES.has(r.source.kind) && typeof r.rule.uuid === 'string');
    if (rules.length === 0) return [];
    const factsByLevel = new Map<number, ReturnType<typeof buildSheetFacts>>();
    const out: GrantedInventoryItem[] = [];
    for (const { rule, source, selections } of rules) {
        const uuid = resolveSelectionRef(rule.uuid, selections);
        const item = typeof uuid === 'string' ? resolveGrantedEquipment(uuid) : undefined;
        if (!item || typeof uuid !== 'string') continue;
        if (rule.predicate !== undefined) {
            const level = source.level ?? 1;
            let facts = factsByLevel.get(level);
            if (!facts) { facts = buildSheetFacts({ ...character, level }); factsByLevel.set(level, facts); }
            if (evaluateSheetPredicate(withLevelAtoms(rule.predicate), facts) !== 'pass') continue;
        }
        const sourceKey = grantSourceKey(source.kind, source.id);
        const ledgerKey = `${sourceKey}|${uuid}`;
        if (out.some(g => g.ledgerKey === ledgerKey)) continue;
        out.push({ sourceKey, sourceName: source.name, uuid, ledgerKey, item });
    }
    return out;
}

const DAGGER_UUID = 'Compendium.pf2e.equipment-srd.Item.Clan Dagger';

/** The ancestry feature's grant happens on selection only, never on loading an existing dwarf. */
export function grantClanDagger(character: Character, ancestryId: string): Character {
    if (getAncestryByName('Dwarf')?.id !== ancestryId) return character;
    const sourceKey = grantSourceKey('ancestry', ancestryId);
    const key = sourceKey + '|' + DAGGER_UUID;
    const item = resolveGrantedEquipment(DAGGER_UUID);
    if (!item || character.grantedItemLedger?.[key] !== undefined || character.equipment.some(e => e.id === item.id)) return character;
    const entry = toEquippedItem(item, sourceKey);
    return {
        ...character,
        equipment: [...character.equipment, entry],
        grantedItemLedger: { ...character.grantedItemLedger, [key]: entry.instanceId! },
    };
}

function toEquippedItem(item: ResolvedGrantedItem, sourceKey: string): EquippedItem {
    return {
        id: item.id,
        instanceId: generateInstanceId(),
        name: item.name,
        bulk: item.bulk,
        quantity: 1,
        invested: false,
        worn: false,
        grantedBy: sourceKey,
        ...(item.isContainer ? { isContainer: item.isContainer, capacity: item.capacity } : {}),
        ...(item.baseRunes ? { runes: { ...item.baseRunes } } : {}),
    };
}

/** Whether the inventory entry was put there by a feat / heritage / background. */
export function isGrantedInventoryItem(item: Pick<EquippedItem, 'grantedBy'>): boolean {
    return !!item.grantedBy;
}

// The helpers live in a leaf module (grantedItemsActive.ts) so the rule / Bulk readers can use them without import cycles
export { activeEquipment, isInactiveGrantedItem, countInvestedItems } from './grantedItemsActive';

const ITEM_GRANT_REF = /^\{item\|flags\.(?:pf2e|system)\.itemGrants\.([\w-]+)\.id\}$/;

/**
 * `ItemAlteration` rules of the granted armor that is worn (Reinforced Chassis: «+3 item bonus to AC … at 5th level
 * the item bonus increases to +4 and at 10th level +5»): `armorClass.acBonus` = the armor's own bonus + the `ac-bonus`
 * alterations whose predicate holds. Computed from the armor data each time (not added to the stored value), so
 * repeated recalculations and level changes never stack. Other worn armor is left alone.
 */
export function applyGrantedArmorAlterations(character: Character): Character {
    if (!character.equippedArmor) return character;
    const worn = (character.equipment || []).find(e => e.grantedBy && !e.grantedInactive && e.id === character.equippedArmor
        && (!character.equippedArmorInstanceId || e.instanceId === character.equippedArmorInstanceId));
    const armor = worn ? getArmor().find(a => a.id === worn.id) : undefined;
    if (!worn?.grantedBy || !armor) return character;
    const wornSource = normalizeGrantKey(worn.grantedBy);
    const rules = getActiveRules(character, ['GrantItem', 'ItemAlteration']).filter(r => grantSourceKey(r.source.kind, r.source.id) === wornSource);
    const flags = new Set(rules
        .filter(r => r.rule.key === 'GrantItem' && typeof r.rule.flag === 'string' && resolveGrantedEquipment(resolveSelectionRef(r.rule.uuid, r.selections) as string | undefined)?.id === worn.id)
        .map(r => r.rule.flag as string));
    const alterations = rules.filter(r => {
        if (r.rule.key !== 'ItemAlteration' || r.rule.property !== 'ac-bonus' || (r.rule.mode ?? 'add') !== 'add') return false;
        const flag = typeof r.rule.itemId === 'string' ? ITEM_GRANT_REF.exec(r.rule.itemId)?.[1] : undefined;
        return !!flag && flags.has(flag);
    });
    if (alterations.length === 0) return character;
    const facts = buildSheetFacts(character);
    let bonus = 0;
    for (const { rule, selections } of alterations) {
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        bonus += evaluateRuleNumber(rule.value, character, selections) ?? 0;
    }
    const acBonus = armor.acBonus + bonus;
    return character.armorClass.acBonus === acBonus ? character : { ...character, armorClass: { ...character.armorClass, acBonus } };
}

/**
 * Reconciles `character.equipment` and `grantedItemLedger` with the character's sources (see the file header).
 * `invalidFeats`: the ancestry feats the recalculation ignores (they keep their grants, inactive). Returns the same
 * character when nothing changes. A granted armor is worn when it is added (or becomes active again) and no armor is
 * worn; a worn armor that is gone or inactive is taken off (AC, Dex cap and penalties read those fields).
 */
export function syncGrantedItems(character: Character, invalidFeats: Character['feats'] = []): Character {
    return releaseInactiveShield(syncGrantedItemsCore(character, invalidFeats));
}

/**
 * A shield that is carried (`equippedShield`) but whose inventory entry is a granted one that is inactive (source above
 * the level / invalid) is stowed, like the worn armor: no AC, no raised shield, no Shield Block. Runs on every
 * recalculation, so a save written before this rule (inactive entry still carried) is repaired too. The shield's
 * current HP is kept on its entry (`customization.currentHP`): when the entry is active again it is carried again with those HP.
 */
function releaseInactiveShield(character: Character): Character {
    const id = character.equippedShield;
    if (!id) return character;
    const equipment = character.equipment || [];
    const carried = getEquippedShieldEntry(character); // the same entry the Defense panel shows
    if (!carried?.grantedInactive) return character;
    return {
        ...character,
        equippedShield: undefined,
        equippedShieldInstanceId: undefined,
        shieldState: undefined,
        // marked, so it goes back to the slot when active again (and only then)
        equipment: withShieldCurrentHp(equipment, id, character.shieldState?.currentHp, carried.instanceId)
            .map(e => (e.instanceId === carried.instanceId && e.id === id ? { ...e, releasedFromSlot: 'shield' as const } : e)),
    };
}

function syncGrantedItemsCore(character: Character, invalidFeats: Character['feats'] = []): Character {
    // A save written with `feat:<_id>` keys (registry and grantedBy) is read with the slug keys
    const storedLedger = character.grantedItemLedger || {};
    const storedEquipment = character.equipment || [];
    const keysToMigrate = Object.keys(storedLedger).some(k => normalizeGrantKey(k) !== k) || storedEquipment.some(e => e.grantedBy && normalizeGrantKey(e.grantedBy) !== e.grantedBy);
    const ledger = keysToMigrate ? Object.fromEntries(Object.entries(storedLedger).map(([k, v]) => [normalizeGrantKey(k), v])) : storedLedger;
    const equipment = keysToMigrate ? storedEquipment.map(e => (e.grantedBy && normalizeGrantKey(e.grantedBy) !== e.grantedBy ? { ...e, grantedBy: normalizeGrantKey(e.grantedBy) } : e)) : storedEquipment;
    // feats-grezzo: `invalidFeats` (talenti di antenato invalidi + inattivi d'archetipo, calcolati da recalculateCharacter) e' gia' il filtro; present deve vedere ogni voce
    const validFeats = (character.feats || []).filter(f => !invalidFeats.includes(f));
    // present = the source exists (any level, any validity); active = it grants now
    const present = getGrantedInventoryItems({ ...character, level: 99 });
    const active = getGrantedInventoryItems({ ...character, feats: validFeats });
    // Keep the original instance while Clan Pistol replaces it, just as for a feat above the current level.
    const daggerKey = Object.keys(ledger).find(key => key.startsWith('ancestry:') && key.endsWith('|' + DAGGER_UUID));
    const dagger = daggerKey && resolveGrantedEquipment(DAGGER_UUID);
    if (daggerKey && dagger && daggerKey === 'ancestry:' + character.ancestryId + '|' + DAGGER_UUID) {
        const grant = { sourceKey: 'ancestry:' + character.ancestryId, sourceName: 'Dwarf', uuid: DAGGER_UUID, ledgerKey: daggerKey, item: dagger };
        present.push(grant);
        if (!active.some(g => g.sourceKey === 'feat:clan-pistol')) active.push(grant);
    }
    if (present.length === 0 && Object.keys(ledger).length === 0 && !equipment.some(e => e.grantedBy)) return character;
    const presentKeys = new Set(present.map(g => g.ledgerKey));
    const activeKeys = new Set(active.map(g => g.ledgerKey));

    let changed = false;
    const next = [...equipment];
    const grips = new Map<string, NonNullable<EquippedItem['wielded']>>();
    const nextLedger: Record<string, string> = {};
    const gone: EquippedItem[] = [];
    const deactivated: EquippedItem[] = [];
    const keptPile: EquippedItem[] = [];
    let autoWear: EquippedItem | undefined;
    let autoCarry: EquippedItem | undefined;
    const indexOfInstance = (instanceId: string) => next.findIndex(e => e.instanceId === instanceId);

    // 1. The source is gone. Keep a personalized copy as the player's own, linked only by the existing ledger.
    for (const [key, instanceId] of Object.entries(ledger)) {
        if (presentKeys.has(key)) continue;
        const i = instanceId ? indexOfInstance(instanceId) : -1;
        if (i < 0) {
            // Selling the birth dagger is final, even while the player has another ancestry.
            if (key === daggerKey) nextLedger[key] = '';
            continue;
        }
        const entry = next[i];
        if (!entry.grantedBy) {
            // Already released. Do not remove it on a later recalculation, even if the player takes its runes off.
            nextLedger[key] = instanceId;
            continue;
        }
        const uuid = key.slice(key.indexOf('|') + 1);
        const original = resolveGrantedEquipment(uuid);
        // Older ledgers may store a short item key instead of a UUID.
        if ((original && original.id !== entry.id) || entry.grantedBy + '|' + uuid !== key) continue;
        const { grantedBy: _gone, grantedInactive: _inactive, releasedFromSlot: _slot, ...rest } = entry;
        void _gone; void _inactive; void _slot;
        const customized = (original && (entry.name !== original.name || entry.bulk !== original.bulk)) || entry.customization || entry.containerId
            || entry.affixedTo || equipment.some(e => e.affixedTo === instanceId)
            || JSON.stringify(entry.runes) !== JSON.stringify(original?.baseRunes);
        // Keep the existing protection for any other change to the birth dagger (including an increased quantity).
        const changedDagger = key === daggerKey && (rest.quantity !== 1 || rest.worn || rest.invested
            || Object.entries(rest).some(([k, v]) => v !== undefined && !['id', 'instanceId', 'name', 'bulk', 'quantity', 'worn', 'invested'].includes(k)));
        changed = true;
        if (customized || changedDagger) {
            next[i] = rest;
            nextLedger[key] = instanceId;
            keptPile.push(rest);
        } else if ((entry.quantity ?? 1) > 1) {
            next[i] = { ...rest, quantity: (entry.quantity ?? 1) - 1 };
            keptPile.push(next[i]); // the remaining copy is the player's own: no granted alteration applies to it any more
        } else {
            next.splice(i, 1);
            gone.push(entry);
        }
    }

    // 2. Grants that exist: keep the ledger, switch the entry active / inactive, or grant it for the first time
    for (const g of present) {
        const isActive = activeKeys.has(g.ledgerKey);
        let instanceId = ledger[g.ledgerKey];
        if (instanceId === undefined) {
            // An entry stamped before the ledger existed (same source, same item) is adopted
            const adopted = next.find(e => e.grantedBy === g.sourceKey && e.id === g.item.id && !Object.values(ledger).includes(e.instanceId ?? ''));
            if (adopted?.instanceId) instanceId = adopted.instanceId;
        }
        if (instanceId === undefined) {
            if (!isActive) continue; // not granted yet: it will be when the source reaches the level / becomes valid
            changed = true;
            if (next.some(e => e.id === g.item.id && !e.grantedBy)) { nextLedger[g.ledgerKey] = ''; continue; } // already held by hand: no second copy
            const entry = toEquippedItem(g.item, g.sourceKey);
            next.push(entry);
            nextLedger[g.ledgerKey] = entry.instanceId!;
            if (g.item.kind === 'armor' && !character.equippedArmor && !autoWear) autoWear = entry;
            continue;
        }
        nextLedger[g.ledgerKey] = instanceId;
        if (instanceId === '') continue;
        const i = indexOfInstance(instanceId);
        if (i < 0) continue; // sold, used up or deleted by the player: never granted again
        const entry = next[i];
        const wasInactive = !!entry.grantedInactive;
        if (!!entry.grantedInactive === !isActive && entry.grantedBy === g.sourceKey) continue;
        changed = true;
        const { grantedInactive: _drop, releasedFromSlot: released, ...rest } = entry;
        void _drop;
        // Defer returning grips until every departing item and shield has left its slot.
        if (isActive && wasInactive && rest.wielded && g.item.kind === 'weapon') {
            grips.set(instanceId, rest.wielded);
            delete rest.wielded;
        }
        next[i] = { ...rest, grantedBy: g.sourceKey, ...(isActive ? {} : { grantedInactive: true, ...(released ? { releasedFromSlot: released } : {}) }) };
        if (!isActive) deactivated.push(entry);
        // back in its slot only if it was worn / carried when it went inactive
        else if (wasInactive && g.item.kind === 'armor' && released === 'armor' && !character.equippedArmor && !autoWear) autoWear = next[i];
        else if (wasInactive && g.item.kind === 'shield' && released === 'shield' && !character.equippedShield && !autoCarry) autoCarry = next[i];
    }
    if (!changed && !keysToMigrate && Object.keys(nextLedger).length === Object.keys(ledger).length && Object.entries(nextLedger).every(([k, v]) => ledger[k] === v)) return character;

    const removedContainers = gone.filter(e => e.isContainer);
    const remaining = removedContainers.length ? next.map(item =>
        removedContainers.some(container => isInContainer(item, container, equipment)) ? { ...item, containerId: undefined } : item) : next;
    let result: Character = { ...character, equipment: remaining, grantedItemLedger: nextLedger };
    if (Object.keys(nextLedger).length === 0) delete result.grantedItemLedger;
    const takenOff = [...gone, ...deactivated];
    if (character.equippedArmor && takenOff.some(d => d.id === character.equippedArmor && (!character.equippedArmorInstanceId || d.instanceId === character.equippedArmorInstanceId))
        && !activeEquipment(next).some(e => e.id === character.equippedArmor)) {
        const worn = deactivated.find(d => d.id === character.equippedArmor && (!character.equippedArmorInstanceId || d.instanceId === character.equippedArmorInstanceId));
        result = {
            ...result, equippedArmor: undefined, equippedArmorInstanceId: undefined, armorClass: { ...result.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 },
            // marked, so it is worn again when active again (and only then)
            equipment: worn ? (result.equipment || []).map(e => (e.instanceId === worn.instanceId ? { ...e, releasedFromSlot: 'armor' as const } : e)) : result.equipment,
        };
    }
    // A pile left worn after its source went: back to the armor's own item bonus (the alteration lived on the granted copy)
    const keptWorn = keptPile.find(d => d.id === result.equippedArmor && (!result.equippedArmorInstanceId || d.instanceId === result.equippedArmorInstanceId));
    const keptArmor = keptWorn ? getArmor().find(a => a.id === keptWorn.id) : undefined;
    if (keptArmor && result.armorClass.acBonus !== keptArmor.acBonus) result = { ...result, armorClass: { ...result.armorClass, acBonus: keptArmor.acBonus } };
    // A granted shield whose entry was removed (its source is gone) cannot stay carried
    if (result.equippedShield && gone.some(d => d.id === result.equippedShield && (!result.equippedShieldInstanceId || d.instanceId === result.equippedShieldInstanceId))
        && !activeEquipment(next).some(e => e.id === result.equippedShield)) {
        result = { ...result, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined };
    }
    if (gone.length) result = replaceRemovedDefenseCopies(character, result);
    const armorData = autoWear ? getArmor().find(a => a.id === autoWear!.id) : undefined;
    if (autoWear && armorData) result = equipArmorFromInventory(result, armorData, autoWear.instanceId);
    // A granted shield that becomes active again and no shield is carried: carried again (lowered, with the HP saved on its entry)
    const shieldData = autoCarry ? getShields().find(sh => sh.id === autoCarry!.id) : undefined;
    const available = () => getHandsFree(result) - (result.activeToggles?.includes(HELD_OBJECT_TOGGLE) ? 1 : 0);
    if (autoCarry && shieldData && available() > 0) result = equipShieldFromInventory(result, shieldData, autoCarry.instanceId);
    for (const [id, wielded] of grips) {
        const entry = result.equipment.find(e => e.instanceId === id);
        if (!entry) continue;
        const held = { ...entry, wielded };
        const wanted = getEffectiveWieldedHands(result, held, getWeapons().find(w => w.id === held.id));
        if (wanted && wanted <= available()) {
            result = { ...result, equipment: result.equipment.map(e => e === entry ? held : e) };
        }
    }
    return result;
}
