/**
 * Which entry of the sheet is the background's own feat: a bonus entry WITHOUT a `grantedBy` tag. A leaf module, because the
 * Dedication removal asks it and cannot import backgroundItemFeats (import cycle).
 */
import type { CharacterFeat } from '../types/character';
import { getBackgrounds, getFeatById } from '../data/pf2e-loader';
import { CUSTOM_ID_PREFIX } from '../types/customPack';

type Background = ReturnType<typeof getBackgrounds>[number];

/** The ids of the feats the background gives (Hermean Heritor and Returned have two) */
export function backgroundItemFeatIds(background: { featId?: string; featIds?: string[] }): string[] {
    return background.featIds?.length ? background.featIds : background.featId ? [background.featId] : [];
}

/** A sheet can store a feat by slug or by Foundry id */
export const canonicalFeatId = (id: string) => getFeatById(id)?.id ?? id;

export const findBackground = (id: string | undefined): Background | undefined => (id ? getBackgrounds().find(b => b.id === id) : undefined);

export function isOwnEntryOf(background: Background | undefined, entry: CharacterFeat): boolean {
    if (!background || entry.source !== 'bonus' || entry.grantedBy) return false;
    // A personal bonus has no provenance. Matching the pack's current definition
    // is not evidence that the pack gave it.
    if (background.id.startsWith(CUSTOM_ID_PREFIX) && entry.customBackgroundGrant?.id !== background.id) return false;
    const featId = canonicalFeatId(entry.featId);
    return backgroundItemFeatIds(background).some(id => canonicalFeatId(id) === featId);
}

/** True for the copy the background `backgroundId` itself gave */
export function isBackgroundOwnEntry(backgroundId: string | undefined, entry: CharacterFeat): boolean {
    if (entry.customBackgroundGrant) return entry.customBackgroundGrant.id === backgroundId;
    return isOwnEntryOf(findBackground(backgroundId), entry);
}
