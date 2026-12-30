/**
 * The Hellknight orders and their favored weapons (Lost Omens: Hellfire Dispatches, "Hellknight Order Favored Weapons").
 * The order is picked on the Hellknight Dedication (featSupplementRules); order feats and Hell's Armaments read it.
 */

/**
 * "Order Benefits" (Hellfire Dispatches p. 28): the lesser benefit comes with Order Training (and Order Cross-Training),
 * the greater one with Advanced Order Training. Same pairs as the Foundry order features. The lesser orders use the
 * benefits of one of these seven (p. 29 sidebar): their members pick that order.
 */
export const HELLKNIGHT_ORDER_BENEFITS: Record<string, { lesser: string; greater: string }> = {
    chain: { lesser: 'shackles-of-law', greater: 'sturdy-bindings' },
    gate: { lesser: 'locate-lawbreakers', greater: 'devil-allies' },
    godclaw: { lesser: 'dedication-to-the-five', greater: 'blessing-of-the-five' },
    nail: { lesser: 'trailblazing-stride', greater: 'reveal-beasts' },
    pyre: { lesser: 'righteous-resistance', greater: 'spiritual-disruption' },
    rack: { lesser: 'disillusionment', greater: 'silence-heresy' },
    scourge: { lesser: 'fear-no-law,-fear-no-one', greater: 'seek-injustice' },
};

export const HELLKNIGHT_ORDER_WEAPONS: Record<string, string[]> = {
    chain: ['flail', 'spiked-chain'],
    gate: ['dagger'],
    godclaw: ['morningstar'],
    nail: ['halberd', 'lance'],
    pyre: ['glaive'],
    rack: ['longsword', 'whip'],
    scourge: ['mace', 'scourge', 'whip'],
};
