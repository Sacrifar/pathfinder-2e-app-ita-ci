/**
 * Wayfinders that hold aeon stones, with their number of slots (fix-investiti-2). A leaf module with no imports:
 * `utils/grantedItemsActive.ts` (investiture count) reads it, and that file must stay free of import cycles.
 *
 * Wayfinder (Pathfinder Society Guide / GM Core): «An indentation in the middle of the wayfinder can hold a single aeon stone …
 * You invest a wayfinder and the aeon stone within it simultaneously, and they count as only one item toward your investiture limit.
 * An invested aeon stone slotted in a wayfinder also grants its resonant power. If you have more than one wayfinder with an invested
 * aeon stone on your person at a given time, destructive interference from their resonance prevents you from gaining benefits from any of them.»
 * Bi-Resonant Wayfinder: «two aeon stone slots, and the aeon stones in both slots grant their resonant powers without interfering with each other.
 * The bi-resonant wayfinder and the two aeon stones count as two items toward your investiture limit.»
 * Archaic Wayfinder: «can hold an aeon stone and activate its resonant power … counts against the limit of one wayfinder with a slotted resonant aeon stone».
 * Not hosts: the Wayfinderfinder holds a wayfinder, not a stone («provides no benefits»); the Razmiri Wayfinder is a fake (not invested, no slot in its text).
 * Keys are Foundry `_id`s; the comment gives the item.
 */
export const WAYFINDER_SLOTS: Readonly<Record<string, number>> = {
    gbwr57aT9ou8yKWT: 1, // Wayfinder
    o5jn0wvPaSh65p3J: 1, // Hummingbird Wayfinder
    SCkQb4QdFWkATiby: 1, // Vanishing Wayfinder
    PhjutBgR1egCuHvY: 1, // Wayfinder of Rescue
    SMBPvsZH7yAsGSQa: 1, // Elemental Wayfinder (Air)
    PMmJ47MLUXAWmXFg: 1, // Elemental Wayfinder (Earth)
    JhDhFq2JGBGR2lwb: 1, // Elemental Wayfinder (Fire)
    QZliTmapMRrEJ6q8: 1, // Elemental Wayfinder (Water)
    KlkPJgiCiHpuyNpv: 1, // Chronicler Wayfinder
    XLGJ1bLhMtP1jc2w: 1, // Fashionable Wayfinder
    sRpA9sGZe1P0EERB: 1, // Homeward Wayfinder
    z6eQdPTgSxTLR1Qr: 1, // Shining Wayfinder
    hyMbJb2MRF5beIaU: 1, // Archaic Wayfinder
    LDVqBvMNNcRBucW1: 2, // Bi-Resonant Wayfinder
};

/** Aeon stones are the catalog items named «Aeon Stone (…)» */
export const isAeonStoneName = (name: string | undefined): boolean => !!name && name.startsWith('Aeon Stone (');
