/**
 * Senses that an item in use gives all the time, with no Foundry `Sense` rule (fix-investiti-2): invested, or just worn
 * for an item without the invested trait (`needs: 'worn'`).
 * Read by `recalculateSenses` (utils/recalcMovementSenses.ts): the sense is listed with the item as its source.
 * Only the effects that are a sense for the wearer with no limit go here; a constant effect with a limit
 * (Soulfeeding Mask: only against living or undead creatures) or one that is not a sense (Third Eye: Detect Magic)
 * is a «Constant» row of the item instead (data/itemSpells/invested.ts, frequency 'constant').
 * Keys are Foundry `_id`s; the comment gives the item.
 */
export interface ItemConstantSense {
    /** Foundry sense slug (`senses.<type>` in the UI dictionaries) */
    type: string;
}

export const ITEM_CONSTANT_SENSES: Record<string, { name: string; needs?: 'worn'; senses: ItemConstantSense[] }> = {
    // Robe of Eyes: «you constantly benefit from the effects of a 2nd-rank See the Unseen spell»
    KFfM3Y8SbhdxpbQI: { name: 'Robe of Eyes', senses: [{ type: 'see-invisibility' }] },
    // Perfected Robes (artifact): «The robes bless you with constant Truesight (+32 counteract bonus)»
    BSIdE57Zuvv5iX93: { name: 'Perfected Robes', senses: [{ type: 'truesight' }] },
    // Oculus of Abaddon (artifact, no invested trait): «Once placed, an oculus grants you constant Darkvision»
    '4LnRc8lZjprPPQ0z': { name: 'Oculus of Abaddon', needs: 'worn', senses: [{ type: 'darkvision' }] },
};
