import type { ActiveEffect, Character, EquippedItem } from '../types/character';
import { getEffectById, type EffectDef } from '../data/effectLibrary';
import { addCoins, cpToCoins } from './coinPurse';
import { activateEffect } from './effectActivation';
import { timedLibraryEffect } from './compositionDuration';
import { createActiveEffect, defaultEffectRank, effectMaxRank, normalizeEffectChoices } from './effectInstances';
import { keepEquippedDefenseItem } from './defenseEquip';
import { getEquippedShieldEntry } from './equippedDefense';
import { syncBlessedShieldHp } from './blessedShieldHp';
import { containerCopies } from './containerCopies';
import { itemKey } from './equipmentInstance';
import { isGameDataReady } from '../data/gameDataStore';
import { getGearById } from '../data/pf2e-loader';

/** Largest coin gift a member may send in one go, in copper (1,000,000 gp). Mirrored by firestore.rules. */
export const COIN_GIFT_MAX_CP = 100_000_000;
/** Document-id prefix of a coin gift (`coin_<saleId>`); item gifts use Firestore auto-ids. Mirrored by firestore.rules. */
export const COIN_GIFT_ID_PREFIX = 'coin_';

/** Server timestamps are transport metadata; delivery only needs these fields. */
export interface SessionItemGift {
    id: string;
    item: EquippedItem;
    fromName: string;
    copper?: undefined;
}

/** Common fund: coins another session member sends after selling items. */
export interface SessionCoinGift {
    id: string;
    /** Copper pieces (positive integer); converted to optimal coins on delivery */
    copper: number;
    fromName: string;
    fromUid?: string;
    item?: undefined;
}

/**
 * What a GM sends to apply an effect the character suffers (L-E5b-2): ONLY the library id, the rank and the picks. The rules always come
 * from the receiver's own catalog (same model as `acceptAllyOffer`): a payload carrying `rules` or anything else is never read.
 */
export interface SessionEffectPayload {
    effectId: string;
    rank?: number;
    choices?: Record<string, string>;
}

/** The GM applies an effect of the library (flagged `received`) to a player character. Mirrored by firestore.rules (`effect` map). */
export interface SessionEffectGift {
    id: string;
    effect: SessionEffectPayload;
    fromName: string;
    item?: undefined;
    copper?: undefined;
}

export type SessionGift = SessionItemGift | SessionCoinGift | SessionEffectGift;

export function isCoinGift(gift: SessionGift): gift is SessionCoinGift {
    return gift.item === undefined && gift.copper !== undefined && (gift as { effect?: unknown }).effect === undefined;
}

export function isEffectGift(gift: SessionGift): gift is SessionEffectGift {
    return gift.item === undefined && (gift as { effect?: unknown }).effect !== undefined;
}

/** What the receiver does with a gift: `ignored` = a shape (or an effect id) this client does not know, deleted without an error banner */
export type SessionGiftKind = 'item' | 'coin' | 'effect' | 'ignored';

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The effect of an effect gift, resolved against the local catalog; undefined when the id is unknown or the entry is not a received effect */
export function resolveEffectGift(gift: SessionGift): EffectDef | undefined {
    const effect = (gift as { effect?: unknown }).effect;
    if (!isPlainObject(effect) || typeof effect.effectId !== 'string') return undefined;
    const def = getEffectById(effect.effectId);
    return def?.received === true ? def : undefined;
}

export function sessionGiftKind(gift: SessionGift): SessionGiftKind {
    const raw = gift as { item?: unknown; effect?: unknown; copper?: unknown };
    if (raw.effect !== undefined) return raw.item === undefined && resolveEffectGift(gift) ? 'effect' : 'ignored';
    // Any object item is delivered as before this lot (the rules validate its shape): a missing name is not a reason to drop it silently
    if (raw.item !== undefined) return isPlainObject(raw.item) ? 'item' : 'ignored';
    return raw.copper !== undefined ? 'coin' : 'ignored';
}

/** Instance id of the effect a gift switches on: deterministic, so a redelivery finds it already there */
export function effectGiftInstanceId(giftId: string): string {
    return `gm:${giftId}`;
}

/**
 * Rank and picks read from the network, reduced to what the catalog allows (rank within the entry's range, only valid options).
 * The rank is the GM's: `rankFixed` keeps it even when the receiver holds the feat of a `rankIsLevel` effect (whose number would otherwise follow the sheet).
 */
export function effectFromGift(def: EffectDef, payload: SessionEffectPayload, instanceId: string): ActiveEffect {
    const offered = payload.rank;
    const rank = def.rankable && typeof offered === 'number' && Number.isInteger(offered)
        ? Math.max(def.level, Math.min(effectMaxRank(def), offered))
        : defaultEffectRank(def);
    const picks: Record<string, string> = {};
    if (isPlainObject(payload.choices)) {
        for (const [flag, value] of Object.entries(payload.choices).slice(0, 20)) if (typeof value === 'string') picks[flag] = value;
    }
    const effect = createActiveEffect(def, instanceId, { rank, choices: normalizeEffectChoices(def, picks) });
    return def.rankIsLevel ? { ...effect, rankFixed: true } : effect;
}

const sameChoices = (a: Record<string, string> | undefined, b: Record<string, string> | undefined): boolean => {
    const ea = Object.entries(a ?? {}).sort(([x], [y]) => x.localeCompare(y));
    const eb = Object.entries(b ?? {}).sort(([x], [y]) => x.localeCompare(y));
    return ea.length === eb.length && ea.every(([key, value], i) => key === eb[i][0] && value === eb[i][1]);
};

/**
 * Switches on the gifted effect without ever stacking two cards of the same effect: one already active with the same picks and rank is
 * left as it is (the gift is consumed all the same), unless it has fewer rounds left than a new casting; one with different picks or
 * rank is replaced by the new one.
 */
function activateGiftedEffect(character: Character, gifted: ActiveEffect): Character {
    const effect = timedLibraryEffect(character, gifted);
    const same = (character.activeEffects ?? []).filter(e => e.effectId === effect.effectId);
    if (same.some(e => e.rank === effect.rank && sameChoices(e.choices, effect.choices)
        && (!!e.fromAlly || (e.roundsRemaining ?? Infinity) >= (effect.roundsRemaining ?? 0)))) return character;
    if (same.length === 0) return activateEffect(character, effect);
    const without = { ...character, activeEffects: (character.activeEffects ?? []).filter(e => e.effectId !== effect.effectId) };
    return activateEffect(without, effect);
}

/** A coin gift whose amount the rules would never have accepted is recorded as received but pays nothing. */
export function validCoinGiftCopper(copper: unknown): number {
    return typeof copper === 'number' && Number.isInteger(copper) && copper > 0 && copper <= COIN_GIFT_MAX_CP ? copper : 0;
}

/** Apply an immutable gift and receipt together, independently of transport retries. */
export function applyGiftToCharacter(character: Character, gift: SessionGift, instanceId: string, receivedAt: string): Character {
    if (character.receivedSessionGiftIds?.includes(gift.id)) return character;
    const kind = sessionGiftKind(gift);
    // Unknown shape or effect id: nothing to apply, nothing to record (the caller deletes the gift)
    if (kind === 'ignored') return character;
    const receipts = [...(character.receivedSessionGiftIds || []), gift.id];
    if (kind === 'effect') {
        const def = resolveEffectGift(gift)!;
        const instanceId = effectGiftInstanceId(gift.id);
        const present = (character.activeEffects ?? []).some(e => e.id === instanceId);
        // The player may already have removed the effect: the receipt above is what stops a redelivery from bringing it back
        const withEffect = present ? character : activateGiftedEffect(character, effectFromGift(def, (gift as SessionEffectGift).effect, instanceId));
        return { ...withEffect, receivedSessionGiftIds: receipts, updatedAt: receivedAt };
    }
    if (isCoinGift(gift)) {
        return {
            ...character,
            currency: addCoins(character.currency, cpToCoins(validCoinGiftCopper(gift.copper))),
            receivedSessionGiftIds: receipts,
            updatedAt: receivedAt,
        };
    }
    // A GM's inventory location and equipped state do not belong to the recipient.
    const { containerId: _container, wielded: _wielded, ...item } = (gift as SessionItemGift).item;
    // The shield in hand without an inventory entry gets its own first, as for «Buy»: an equal one received would resolve as the one in hand
    const owner = item.id === character.equippedShield && !getEquippedShieldEntry(character) ? keepEquippedDefenseItem(character, 'shield') : character;
    const gear = !item.custom && isGameDataReady() ? getGearById(item.id) : undefined;
    const received = { ...item, instanceId, worn: false, invested: false,
        ...(gear?.isContainer ? { isContainer: true, capacity: gear.capacity } : {}) };
    const copies = containerCopies(received, new Set((owner.equipment ?? []).map(itemKey)));
    const result = {
        ...owner,
        equipment: [...(owner.equipment || []), ...copies],
        receivedSessionGiftIds: receipts,
        updatedAt: receivedAt,
    };
    return received.customization && 'currentHP' in received.customization
        ? syncBlessedShieldHp(result, true, received) : result;
}
