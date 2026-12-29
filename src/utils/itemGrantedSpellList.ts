import type { Character, EquippedItem } from '../types/character';
import { getSpellGrantingItem, getSpellForItemChoice, getRuneSpellItems, isRestoredByHand, isUncountedFrequency, type ItemFormLimit, type ItemFrequency, type ItemSpellUse, type ItemSummonElement } from '../data/spellGrantingItems';
import { getEquippedArmorEntry } from './equippedDefense';
import { HANDWRAPS_ID } from './fistStrike';
import { getBattleForms } from '../data/battleForms';
import { findSummonItemSource } from '../data/summonItemSources';
import { getSummonRuleForSpell } from './summonSpellTable';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getContentNameIt } from '../data/translations';
import { getCustomItemInnateSpells } from './customItems';
import { itemKey } from './equipmentInstance';
import { activeEquipment, ruleEquipment } from './grantedItemsActive';
import { affixRuleOf, getAffix, lacksNeededAffixed } from './spellheartAffix';
import { isItemInUse } from './itemInUse';
import { getChampionCause } from './championReactionSystem';
import { getAutoHeightenRank, getMaxSlotRank } from './spellHeightening';
import { creatureNameIt } from './creatureNames';
import { wandInfo, wandStateOf } from './wands';
import { namedWandSpell, wandOwnRolls, wandActionRolls, type WandRoll, type WandActionRolls } from './namedWands';
import { scrollInfo } from './scrolls';
import { getSpellById, getWeapons } from '../data/pf2e-loader';
import { getItemSpellAccess, itemCatalogTraits, itemSpellLevel, type ItemSpellAccess } from './itemSpellAccess';
import { clearTrickReady, recordItemTrickOutcome, type TrickOutcome } from './trickMagicItem';
import { resonanceOf } from './wayfinderSlots';

export interface ItemGrantedSpellEntry {
    spellId: string;
    itemId: string;
    itemName: string;
    itemNameIt?: string;
    note?: string;
    noteIt?: string;
    rank?: number;
    /** Nothing of the spell is rolled (Guardian Shield: its guardian cannot attack) */
    noRolls?: boolean;
    itemGrantKey?: string;
    /** Official items only: identifies the inventory copy for spend/reset (see spendItemGrantedSpell). */
    castItemKey?: string;
    /** Official items only: where the spent cast is saved when it is not the spell itself (one use shared by two spells) */
    useKey?: string;
    /** Official items only: per day, week, hour, 30 / 10 minutes, minute or round (`maxCasts` times), 'once' = one use ever, 'unlimited' = at will. */
    frequency?: ItemFrequency;
    /** Official items only: casts still available (999 when unlimited). With `rankPool`: spell ranks still available. */
    castsLeft?: number;
    maxCasts?: number;
    /** The uses are a pool of spell ranks (Ring of Spell Turning): casting spends the rank of the spell it is used against */
    rankPool?: boolean;
    /** A generic wand (utils/wands.ts): `widening` casts with the area increase of the Wand of Widening; the row offers the overcharge */
    wand?: { kind: 'magic' | 'widening' | 'named'; overcharged: boolean; checkPending: boolean };
    /** Named wand: the damage rolls written in its Effect (utils/namedWands.ts), offered as buttons on the row */
    wandRolls?: WandRoll[];
    /** Named wand with an action of its own (Chromatic Armor Burst): one damage button per choice */
    wandAction?: WandActionRolls;
    /** Generic scroll (utils/scrolls.ts): casting it consumes one (castsLeft = the quantity) */
    scroll?: boolean;
    /**
     * Wands and scrolls only (GM Core: «it must be on your spell list»): can this character cast it, or must they trick the item (Trick Magic Item), and with which numbers
     * (utils/itemSpellAccess.ts). Absent for the items that are not wands or scrolls and when the spell cannot be resolved.
     */
    access?: ItemSpellAccess;
    /** The item narrows the battle form of the spell (utils/itemBattleForms.ts) */
    form?: ItemFormLimit;
    /** A consumable: using it takes one off the stack (castsLeft = the quantity) */
    consumed?: boolean;
    /** A scroll or consumable with a battle form: the Form tab uses it up when the form is switched on */
    useFromFormTab?: boolean;
    /** A consumable or scroll that summons (Elemental Gem, fragments, bulbs): the summon picker uses it up when the creature is added */
    useFromSummonPicker?: boolean;
    /** The item fixes the element of the summon (utils/summonSources.ts) */
    summonElement?: ItemSummonElement;
}

/** A broken or destroyed wand whose action belongs to whoever wears the armor (Chromatic Armor Burst): a reduced row, no cast button */
export interface BrokenWandAction { itemId: string; itemName: string; itemNameIt?: string; action: WandActionRolls }

/**
 * Chromatic Armor Burst is an action of the creature under the armor (Treasure Vault, Wand of Chromatic Burst: «the target can use the Chromatic Armor Burst action»), not of the wand:
 * after the wand broke on an overcharge the armor can still be active, so the action stays on the sheet (lotto R1). The spell row itself is not offered again (see `getItemGrantedSpellEntries`).
 */
export function getBrokenWandActions(character: Pick<Character, 'equipment'>): BrokenWandAction[] {
    return activeEquipment(character.equipment).flatMap(item => {
        if (item.custom || !namedWandSpell(item.id)) return [];
        const wand = wandStateOf(item);
        const action = wand.broken || wand.destroyed ? wandActionRolls(item.id) : undefined;
        return action ? [{ itemId: item.id, itemName: item.name, itemNameIt: getContentNameIt('equipment', item.name), action }] : [];
    });
}

/**
 * The keys of `grantedSpellCasts` that count for the row saved under `useKey`. A generic wand, or an item whose choices give one counted activation
 * each, has that single activation whatever it holds now (GM Core p. 282, Gate Attenuator): the cast spent with the earlier choice counts.
 * The activations of any other item are separate.
 */
function activationKeys(item: EquippedItem, useKey: string): string[] {
    if (item.custom) return [useKey];
    if (wandInfo(item.name)) return Object.keys(item.grantedSpellCasts ?? {});
    const def = getSpellGrantingItem(item.id);
    const byChoice = (def?.choices ?? []).map(choice => new Set([
        ...[choice.spellId, ...(choice.extraSpellIds ?? [])].flatMap(id => id ? [{ key: id, use: choice.spellUses?.[id] }] : []),
        ...(choice.moreRows ?? []).map(row => ({ key: row.spellId, use: row as ItemSpellUse })),
    ].filter(({ use }) => !isUncountedFrequency(use?.frequency ?? def!.frequency)).map(({ key, use }) => use?.useKey ?? key)));
    const keys = [...new Set(byChoice.flatMap(own => [...own]))];
    return byChoice.every(own => own.size <= 1) && keys.includes(useKey) ? keys : [useKey];
}

/** Casts spent of the row saved under `useKey` */
const spentCasts = (item: EquippedItem, useKey: string): number =>
    activationKeys(item, useKey).reduce((sum, key) => sum + (item.grantedSpellCasts?.[key] ?? 0), 0);

/**
 * Spells currently granted by invested spell-granting items (same rules as recalcSpells.processSpellGrantingItems),
 * for display in the Innate tab. Works for characters without any spellcasting.
 */
export function getItemGrantedSpellEntries(character: Pick<Character, 'equipment'> & Partial<Character>): ItemGrantedSpellEntry[] {
    // wayfinders in destructive interference and their stones give no rows (grantedItemsActive.ruleEquipment)
    const equipment = ruleEquipment(character.equipment);
    const out: ItemGrantedSpellEntry[] = equipment.flatMap(item =>
        getCustomItemInnateSpells({ equipment: [item] }).map(sp => ({
            spellId: sp.spellId, itemId: item.id, itemName: sp.source,
            itemNameIt: getContentNameIt('equipment', sp.source),
            rank: sp.heightenedRank, itemGrantKey: sp.itemGrantKey,
        })));
    // Generic wands (lotto H8): not invested, held; the spell is the one chosen on the item, once a day (the spent cast is `grantedSpellCasts`, reset by a long rest)
    for (const item of equipment) {
        const info = wandInfo(item.name);
        const wand = wandStateOf(item);
        if (!info || item.custom || !wand.spellId || wand.broken || wand.destroyed) continue;
        out.push({
            spellId: wand.spellId, itemId: item.id, itemName: item.name, itemNameIt: getContentNameIt('equipment', item.name),
            rank: info.rank, castItemKey: itemKey(item), frequency: 'daily', maxCasts: 1,
            castsLeft: Math.max(0, 1 - spentCasts(item, wand.spellId)),
            wand: { kind: info.kind, overcharged: !!wand.overcharged, checkPending: !!wand.checkPending },
        });
    }
    // Named wands (lotto I3): the spell and rank are the item's own (nothing saved); same daily use and overcharge
    for (const item of equipment) {
        const fixed = item.custom ? undefined : namedWandSpell(item.id);
        const wand = wandStateOf(item);
        if (!fixed || wand.broken || wand.destroyed) continue;
        const rolls = wandOwnRolls(item.id);
        const action = wandActionRolls(item.id);
        out.push({
            spellId: fixed.spellId, itemId: item.id, itemName: item.name, itemNameIt: getContentNameIt('equipment', item.name),
            rank: fixed.rank, castItemKey: itemKey(item), frequency: 'daily', maxCasts: 1,
            castsLeft: Math.max(0, 1 - (item.grantedSpellCasts?.[fixed.spellId] ?? 0)),
            wand: { kind: 'named', overcharged: !!wand.overcharged, checkPending: !!wand.checkPending },
            ...(rolls.length ? { wandRolls: rolls } : {}),
            ...(action ? { wandAction: action } : {}),
        });
    }
    // Generic scrolls (lotto I3): the spell chosen on the item; one cast per scroll, which is consumed
    for (const item of equipment) {
        if (item.custom || !item.scroll?.spellId) continue;
        const info = scrollInfo(item.name);
        if (!info) continue;
        const n = item.quantity ?? 1;
        out.push({
            spellId: item.scroll.spellId, itemId: item.id, itemName: item.name, itemNameIt: getContentNameIt('equipment', item.name),
            rank: info.rank, castItemKey: itemKey(item), maxCasts: n, castsLeft: n, scroll: true,
        });
    }
    for (const item of equipment) {
        if (item.custom) continue;
        const def = getSpellGrantingItem(item.id);
        // A property rune casts from what it is etched on (below), not as a loose runestone
        if (!def || def.rune || (def.requiresInvestment && !item.invested)) continue;
        // A spellheart or a talisman works only affixed to an item you wear or wield
        const affix = affixRuleOf(item.id) ? getAffix(character, item) : undefined;
        if (affix && affix.status !== 'active') continue;
        // Dragonclaw Scutcheon: the breath only with the cameo and the trophy affixed too
        if (lacksNeededAffixed(character, def.needsAffixed, equipment)) continue;
        // A weapon, shield or armor casts only while wielded, held as the shield or worn
        if (def.inUse && !isItemInUse(character, item)) continue;
        if (def.pair) {
            const copies = equipment.filter(i => i.id === item.id && isItemInUse(character, i));
            // two of them, and the row (with its use) on the first copy only
            if (copies.reduce((n, i) => n + (i.quantity ?? 1), 0) < 2 || copies[0] !== item) continue;
        }
        // Of a stack of talismans only the affixed one can be used
        const stack = affix ? 1 : item.quantity ?? 1;
        // An item with one fixed spell needs no selection (an emptied one saved before counts as none)
        const selected = item.spellGrant?.selectedChoice
            || (def.choices.length === 1 ? def.choices[0].value : undefined);
        if (!selected) continue;
        const choice = getSpellForItemChoice(item.id, selected);
        if (!choice?.spellId) continue;
        const casts: Array<{ spellId: string; use?: ItemSpellUse; rank?: number }> = [
            ...[choice.spellId, ...(choice.extraSpellIds || [])].map(spellId => ({ spellId, use: choice.spellUses?.[spellId], rank: choice.spellRanks?.[spellId] ?? choice.spellRank })),
            ...(choice.moreRows ?? []).map(row => ({ spellId: row.spellId, use: row, rank: row.rank })),
        ];
        for (const { spellId, use, rank } of casts) {
            if (use?.onlyWith && !equipment.some(i => !i.custom && i.invested && use.onlyWith!.includes(i.id))) continue;
            // An aeon stone's resonant power: only slotted in an invested wayfinder, without interference
            if (use?.resonant && resonanceOf(equipment, item) !== 'active') continue;
            const cause = choice.spellCauses?.[spellId];
            if (cause && getChampionCause(character as Character) !== cause) continue;
            if ((choice.spellMinLevels?.[spellId] ?? 0) > (character.level ?? 1)) continue;
            const useKey = use?.useKey ?? spellId;
            // Half the level, never under the rank of this row (not of the first row of the spell: a repeated one keeps its own)
            const half = choice.rankFromHalfLevel || choice.halfLevelSpellIds?.includes(spellId)
                ? Math.max(rank ?? 1, Math.floor((character.level ?? 1) / 2))
                : undefined;
            const focusRank = choice.focusRankSpellIds?.includes(spellId)
                || (choice.casterHeightenSpellIds?.includes(spellId) && getMaxSlotRank(character as Character) > (rank ?? 1))
                ? Math.max(rank ?? 1, getAutoHeightenRank(character.level ?? 1))
                : undefined;
            const castRank = focusRank ?? half ?? rank;
            const summonElement = choice.summonElements?.[spellId] ?? formElement(choice.form, spellId);
            // The limit of the item narrows its battle form, not the other spells it casts
            const form = choice.form && spellId === choice.spellId ? choice.form : undefined;
            // A fragment or tattoo whose choice narrows the form: the choice tells two copies apart
            const picked = def.choices.length > 1 && choice.form ? choice : undefined;
            const itemName = picked ? `${def.name} (${picked.label})` : def.name;
            // Two copies of the same item give the rows once (two fragments of different elements summon and become different things)
            if (out.some(e => e.spellId === spellId && e.itemId === item.id && e.rank === castRank && e.itemName === itemName && e.summonElement === summonElement)) continue;
            const frequency = use?.frequency ?? def.frequency;
            const uses = use?.rankPool ?? (use?.usesWith && equipment.some(i => !i.custom && i.invested && use.usesWith!.itemIds.includes(i.id))
                ? use.usesWith.uses
                : use?.uses ?? 1);
            const creature = choice.summonByHost?.spellId === spellId && affix?.host ? choice.summonByHost.creatures[affix.host.kind] : undefined;
            out.push({
                spellId,
                itemId: item.id,
                itemName,
                itemNameIt: picked ? `${def.nameIt ?? getContentNameIt('equipment', def.name) ?? def.name} (${picked.labelIt ?? picked.label})` : def.nameIt ?? getContentNameIt('equipment', def.name),
                note: creature ? `${choice.description}. Summons: ${creature}` : choice.description,
                noteIt: creature ? `${choice.descriptionIt}. Evoca: ${creatureNameIt(creature)}` : choice.descriptionIt,
                rank: castRank,
                ...(choice.noRollSpellIds?.includes(spellId) ? { noRolls: true } : {}),
                castItemKey: itemKey(item),
                ...(useKey !== spellId ? { useKey } : {}),
                ...(def.consumed
                    ? { consumed: true, maxCasts: stack, castsLeft: stack }
                    : {
                        frequency,
                        maxCasts: isUncountedFrequency(frequency) ? 999 : uses,
                        castsLeft: isUncountedFrequency(frequency) ? 999 : Math.max(0, uses - spentCasts(item, useKey)),
                        ...(use?.rankPool ? { rankPool: true } : {}),
                    }),
                ...(form ? { form } : {}),
                ...(summonElement ? { summonElement } : {}),
            });
        }
    }
    out.push(...getEtchedRuneEntries(character, equipment));
    // Wands and scrolls (GM Core: «it must be on your spell list»): who can cast from them, or has to trick the item (Trick Magic Item).
    // A «Cast a Spell» activation of another item (spellhearts) only needs a spellcasting class feature: without one it is the same gate.
    const families = new Set(getBattleForms().map(f => f.family));
    for (const entry of out) {
        const spell = getSpellById(entry.spellId);
        const item = equipment.find(i => itemKey(i) === entry.castItemKey);
        if (!spell || !item) continue;
        if ((entry.scroll || entry.consumed) && families.has(spell.name)) entry.useFromFormTab = true;
        // A consumable or scroll that summons: the item's own restricted source (Elemental Gem) or the free choice of the spell (fragments, bulbs, scrolls)
        const summonSource = findSummonItemSource(entry.itemId);
        if ((entry.consumed || entry.scroll) && (summonSource ? summonSource.consumes : getSummonRuleForSpell(spell))) entry.useFromSummonPicker = true;
        const gated = !!getSpellGrantingItem(item.id)?.needsSpellcasting && !hasSpellcastingFeature(character);
        if (!entry.wand && !entry.scroll && !gated) continue;
        entry.access = getItemSpellAccess(character as Character, item, spell, itemSpellLevel(item.id, entry.scroll ? 'scroll' : 'wand', entry.rank ?? spell.rank), itemCatalogTraits(item.id));
    }
    return out;
}

/** An Elemental Fragment of one element summons only that element, as its Elemental Form takes only that one */
const formElement = (form: ItemFormLimit | undefined, spellId: string): ItemSummonElement | undefined => {
    const elements = form?.choices?.spellEffectElementalForm;
    return elements?.length === 1 && getSpellById(spellId)?.name === 'Summon Elemental' ? elements[0] as ItemSummonElement : undefined;
};

/**
 * Property runes that cast (itemSpells/held.ts): etched on a weapon you wield, on your invested handwraps or on the armor you wear. The spent casts are saved on that weapon or armor,
 * under a key of their own (the item may cast the same spell by itself).
 */
function getEtchedRuneEntries(character: Pick<Character, 'equipment'> & Partial<Character>, equipment: EquippedItem[]): ItemGrantedSpellEntry[] {
    // Read for every character at every render: nothing etched, nothing to look up
    if (!equipment.some(host => (host.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes?.length)) return [];
    const runes = new Map(getRuneSpellItems().map(def => [`${def.rune!.host}:${def.rune!.id}`, def]));
    const worn = getEquippedArmorEntry(character as Character);
    const weapons = new Set(getWeapons().map(w => w.id));
    return equipment.flatMap(host => {
        const etched = (host.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes;
        if (!etched?.length) return [];
        // Handwraps of Mighty Blows are worn and invested, never wielded: their weapon runes work on every unarmed attack (fistStrike.getHandwrapsRunes)
        const inUse = host.id === HANDWRAPS_ID ? !!host.invested : weapons.has(host.id) && !!host.wielded && !host.containerId;
        const kind = worn && itemKey(worn) === itemKey(host) ? 'armor' : inUse ? 'weapon' : undefined;
        if (!kind) return [];
        return etched.flatMap(runeId => {
            const def = runes.get(`${kind}:${runeId}`);
            const choice = def?.choices[0];
            if (!def || !choice?.spellId) return [];
            const hostIt = getContentNameIt('equipment', host.name) ?? host.name;
            return [choice.spellId, ...(choice.extraSpellIds ?? [])].map(spellId => {
                const use = choice.spellUses?.[spellId];
                const frequency = use?.frequency ?? def.frequency;
                const useKey = `rune:${runeId}:${use?.useKey ?? spellId}`;
                const uses = use?.uses ?? 1;
                return {
                    spellId,
                    itemId: def.id,
                    itemName: `${def.name} (${host.name})`,
                    itemNameIt: `${def.nameIt ?? getContentNameIt('equipment', def.name) ?? def.name} (${hostIt})`,
                    note: choice.description,
                    noteIt: choice.descriptionIt,
                    rank: choice.spellRanks?.[spellId] ?? choice.spellRank,
                    castItemKey: itemKey(host),
                    useKey,
                    frequency,
                    maxCasts: frequency === 'unlimited' ? 999 : uses,
                    castsLeft: frequency === 'unlimited' ? 999 : Math.max(0, uses - (host.grantedSpellCasts?.[useKey] ?? 0)),
                };
            });
        });
    });
}

/** A caster class or a dedication that gives spellcasting */
const hasSpellcastingFeature = (character: Partial<Character>): boolean =>
    !!(character.classId && isSpellcasterClass(character.classId)) || !!character.spellcasting?.archetypeCasting;

/** The entry of a row that has an access gate (wand, scroll, «Cast a Spell» item without a spellcasting feature); `undefined` for anything else */
const wandScrollEntry = (character: Character, castItemKey: string, spellId?: string) =>
    getItemGrantedSpellEntries(character).find(e => (e.wand || e.scroll || e.access) && e.castItemKey === castItemKey && (spellId === undefined || e.spellId === spellId));

/**
 * The result of the Trick Magic Item check (rolled by the player) of a wand or scroll row: it only counts when the row really asks for the check (`trick-needed`).
 * Success: the spell can be cast until «End turn»; failure: not again this turn; critical failure: not until the long rest. The staff has its own wrapper (`recordStaffTrick`), same state.
 */
export function recordItemSpellTrick(character: Character, castItemKey: string, spellId: string, outcome: TrickOutcome): Character {
    if (wandScrollEntry(character, castItemKey, spellId)?.access?.status !== 'trick-needed') return character;
    return recordItemTrickOutcome(character, castItemKey, outcome);
}

/** The official row of that copy and spell; `useKey` picks one when the copy casts the same spell on two rows */
const officialEntry = (character: Character, castItemKey: string, spellId: string, useKey?: string) =>
    getItemGrantedSpellEntries(character).find(e => !e.itemGrantKey && e.castItemKey === castItemKey && e.spellId === spellId && (useKey === undefined || (e.useKey ?? e.spellId) === useKey));

/**
 * Marks one cast of an official item-granted spell as spent (no-op when unlimited or already spent, or when a wand / scroll cannot be cast by this character: list and Trick Magic Item).
 * A rank pool (Ring of Spell Turning) spends `ranks`, the rank of the spell the activation is used against: over what is left the attempt fails and nothing is spent.
 */
export function spendItemGrantedSpell(character: Character, castItemKey: string, spellId: string, rowKey?: string, ranks = 1): Character {
    const entry = officialEntry(character, castItemKey, spellId, rowKey);
    if (entry?.access && !entry.access.canCast) return character;
    if (entry?.scroll) return consumeScroll(character, castItemKey);
    if (entry?.consumed) return consumeCopy(character, castItemKey);
    if (!entry || entry.maxCasts === undefined || entry.maxCasts >= 999 || (entry.castsLeft ?? 0) <= 0) return character;
    const spent = entry.rankPool ? Math.max(1, Math.floor(ranks)) : 1;
    if (spent > (entry.castsLeft ?? 0)) return character;
    const useKey = entry.useKey ?? spellId;
    return {
        ...character,
        equipment: character.equipment.map(item => itemKey(item) === castItemKey
            ? { ...item, grantedSpellCasts: { ...item.grantedSpellCasts, [useKey]: (item.grantedSpellCasts?.[useKey] ?? 0) + spent } }
            : item),
    };
}

/** «Available again»: the period of a spell has passed (an hour, 30 or 10 minutes, a minute, a round, a recharge), or a one-time use given back by hand. Daily and weekly uses are left to the rest */
export function restoreItemGrantedSpell(character: Character, castItemKey: string, spellId: string, rowKey?: string): Character {
    const entry = officialEntry(character, castItemKey, spellId, rowKey);
    if (!entry || !isRestoredByHand(entry.frequency)) return character;
    const useKey = entry.useKey ?? spellId;
    return {
        ...character,
        equipment: character.equipment.map(item => {
            if (itemKey(item) !== castItemKey || !item.grantedSpellCasts) return item;
            const spent = activationKeys(item, useKey);
            return { ...item, grantedSpellCasts: Object.fromEntries(Object.entries(item.grantedSpellCasts).filter(([key]) => !spent.includes(key))) };
        }),
    };
}

/** Casting a scroll destroys it (GM Core, «Scrolls»): one of the stack is used up; the last one leaves the inventory */
export function consumeScroll(character: Character, castItemKey: string): Character {
    return consumeCopy(character, castItemKey, item => !!item.scroll);
}

/** One copy of a stacked item is used up */
function consumeCopy(character: Character, castItemKey: string, only: (item: Character['equipment'][number]) => boolean = () => true): Character {
    const equipment = character.equipment.flatMap(item => {
        if (itemKey(item) !== castItemKey || !only(item)) return [item];
        const n = item.quantity ?? 1;
        // The copy that was tricked is used up: the next one of the stack needs a check of its own; the next talisman is not affixed
        const { affixedTo: _used, ...rest } = clearTrickReady(item);
        return n > 1 ? [{ ...rest, quantity: n - 1 }] : [];
    });
    return { ...character, equipment };
}

/** The `grantedSpellCasts` keys of an official item's spells with this period (weekly, one-time) */
function spentKeysWith(item: Pick<Character['equipment'][number], 'id' | 'custom'>, period: ItemFrequency): string[] {
    const def = item.custom ? undefined : getSpellGrantingItem(item.id);
    return (def?.choices ?? []).flatMap(choice => [choice.spellId, ...(choice.extraSpellIds ?? [])]
        .filter((id): id is string => !!id && (choice.spellUses?.[id]?.frequency ?? def!.frequency) === period)
        .map(id => choice.spellUses?.[id]?.useKey ?? id));
}

const weeklyUseKeys = (item: Pick<Character['equipment'][number], 'id' | 'custom'>) => spentKeysWith(item, 'week');

/** Spent weekly uses of official items: the rest dialog counts them next to «a week has passed» */
export function countSpentWeeklyItemUses(equipment: Character['equipment'] | undefined): number {
    return (equipment ?? []).reduce((sum, item) =>
        sum + [...new Set(weeklyUseKeys(item))].reduce((n, key) => n + (item.grantedSpellCasts?.[key] ?? 0), 0), 0);
}

/** Long rest: official item-granted spells are available again; the weekly ones only when a week has passed; a one-time use never. */
export function resetItemGrantedSpellsOnRest(character: Character, weekPassed = false): Character {
    // Holy Healing of the Mind Smith's mind weapon, which is not an inventory entry (utils/holyHealing.ts)
    if (character.mindWeaponHealingUsed) {
        const { mindWeaponHealingUsed: _used, ...rested } = character;
        return resetItemGrantedSpellsOnRest(rested as Character, weekPassed);
    }
    if (!character.equipment?.some(item => item.grantedSpellCasts || item.wand?.overcharged || item.wand?.checkPending || item.staff || item.trick)) return character;
    // A wand overcharged «that day» is fresh again (only the rest clears it: a repaired wand is still overcharged that day); a broken or destroyed one stays so
    // A staff's preparation is the daily preparation (GM Core, «Preparing a Staff»): its charges, the extra ones, the charges put by someone else and the «prepared» flag are lost with the rest (utils/staves.ts)
    // Trick Magic Item (any item): the critical failure lasts «until your next daily preparations», so the rest clears it too, with the success and the failure of the turn
    return { ...character, equipment: character.equipment.map(({ grantedSpellCasts, staff: _staff, trick: _trick, ...rest }) => {
        const keep = spentKeysWith(rest, 'once').concat(weekPassed ? [] : weeklyUseKeys(rest));
        const kept = Object.entries(grantedSpellCasts ?? {}).filter(([key]) => keep.includes(key));
        const item = kept.length ? { ...rest, grantedSpellCasts: Object.fromEntries(kept) } : rest;
        return item.wand?.overcharged || item.wand?.checkPending ? { ...item, wand: { ...item.wand, overcharged: false, checkPending: false } } : item;
    }) };
}

/** Records the result of the DC 10 flat check of an overcharged wand: broken on a success, destroyed on a failure (GM Core, «Overcharging a Wand»); the check is no longer pending */
export function recordWandFlatCheck(character: Character, castItemKey: string, outcome: 'success' | 'failure'): Character {
    return {
        ...character,
        equipment: character.equipment.map(i => ((i.wand || namedWandSpell(i.id)) && itemKey(i) === castItemKey) ? { ...i, wand: { ...i.wand, checkPending: false, ...(outcome === 'success' ? { broken: true } : { destroyed: true }) } } : i),
    };
}

/** «Restore» a broken or destroyed wand (repaired or replaced by hand): only that is lifted; the overcharge of the day stays until the rest («destroyed even if it had been repaired») */
export function restoreWand(character: Character, castItemKey: string): Character {
    return {
        ...character,
        equipment: character.equipment.map(i => ((i.wand || namedWandSpell(i.id)) && itemKey(i) === castItemKey) ? { ...i, wand: { ...i.wand, broken: false, destroyed: false, checkPending: false } } : i),
    };
}

/**
 * Overcharge a wand (GM Core, «Overcharging a Wand»): cast the spell once more, then a DC 10 flat check: on a success the wand is broken, on a failure it is destroyed. Overcharging a wand that was
 * already overcharged that day destroys it and casts nothing (`cast: false`). The flat check is the player's roll: `outcome` is what it gave (`undefined` = not rolled yet: the wand is marked
 * overcharged and the cast is allowed).
 */
export function overchargeWand(character: Character, castItemKey: string, outcome?: 'success' | 'failure'): { character: Character; cast: boolean } {
    const item = character.equipment.find(i => itemKey(i) === castItemKey);
    if (!item || !(item.wand?.spellId || namedWandSpell(item.id))) return { character, cast: false };
    // A wand its holder cannot cast (not on their list, no Trick Magic Item success) cannot be overcharged either: nothing is spent and nothing is cast
    const entry = wandScrollEntry(character, castItemKey);
    if (entry?.access && !entry.access.canCast) return { character, cast: false };
    const already = !!item.wand?.overcharged;
    // First time: the cast is allowed and the flat check is pending (until the player records it); with a result already given the wand is broken / destroyed at once
    const wand = already ? { ...item.wand, destroyed: true, checkPending: false }
        : { ...item.wand, overcharged: true, checkPending: outcome === undefined, ...(outcome === 'success' ? { broken: true } : outcome === 'failure' ? { destroyed: true } : {}) };
    return { character: { ...character, equipment: character.equipment.map(i => itemKey(i) === castItemKey ? { ...i, wand } : i) }, cast: !already };
}
