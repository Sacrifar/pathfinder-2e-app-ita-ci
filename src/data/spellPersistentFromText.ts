/**
 * Spells whose persistent damage is part of the base effect (not only a critical / conditional rider) but that
 * Foundry lists only in the description (`@Damage[...[persistent,...]]`), not in `system.damage`.
 * Keyed by the English spell name; `formula` is the damage at the spell's base rank.
 *
 * Two shapes:
 * - the persistent damage comes with every hit (Acid Arrow: attack roll, the persistent damage is not doubled on a critical hit):
 *   the loader appends it as an extra "persistent" damage partial of `damage`, with its own per-interval increase,
 *   so it is shown and rolled like the persistent partials that Foundry does model (Heat Metal, Ancient Dust);
 * - `onFailure`: it depends on the saving throw (no persistent damage on a success; some only on a failure): it is NOT part of `damage`
 *   (the roll of the base damage must not include it) but a separate `LoadedSpell.failurePersistent`, shown as «only on a failure»
 *   and offered as its own roll (see utils/spellFailurePersistent.ts).
 *
 * Not listed in THIS table on purpose: persistent damage that only applies on a critical hit/failure or under a condition
 * (Acid Splash, Caustic Blast, ...): it is not part of the damage the spell always deals; it lives in SPELL_CONDITIONAL_PERSISTENT below.
 */
export interface TextPersistentDamage {
    /** Persistent damage at the base rank, e.g. "1d6" */
    formula: string;
    type: string;
    /** Increase per heightening interval, e.g. "1d6" */
    increment: string;
    /** The persistent damage is taken only when the saving throw is failed (separate from the damage that is always dealt) */
    onFailure?: true;
}

export const SPELL_PERSISTENT_FROM_TEXT: Record<string, TextPersistentDamage> = {
    // floor(rank/2)d6 persistent acid, +1d6 every +2 ranks (attack roll: on a hit, not doubled on a critical hit)
    'Acid Arrow': { formula: '1d6', type: 'acid', increment: '1d6' },
    // floor(rank/2)d6 persistent acid, +1d6 every +2 ranks (Reflex: none on a success)
    'Acid Grip': { formula: '1d6', type: 'acid', increment: '1d6', onFailure: true },
    // rank d4 persistent mental, +1d4 per rank (Will: none on a success)
    'Phantom Pain': { formula: '1d4', type: 'mental', increment: '1d4', onFailure: true },
    // floor(rank/2)d6 persistent piercing, +1d6 every +2 ranks (Fortitude: none on a success; the extra dice against undead are not modelled)
    "Worm's Repast": { formula: '1d6', type: 'piercing', increment: '1d6', onFailure: true },
    // B6 (2026-11-21). Tutti con tiro salvezza: il persistente si subisce con l'esito «fallimento» (successo: nessun persistente)
    // 2d6 persistent fire at rank 3, +1d6 per rank (the initial damage grows by 1d8)
    'Combustion': { formula: '2d6', type: 'fire', increment: '1d6', onFailure: true },
    // ceil(rank/2) persistent fire: 1 at rank 1, +1 every +2 ranks
    "Earth's Bile": { formula: '1', type: 'fire', increment: '1', onFailure: true },
    // rank d4 persistent mental, +1d4 per rank
    'Savor the Sting': { formula: '1d4', type: 'mental', increment: '1d4', onFailure: true },
    // ceil(rank/2)d4 persistent poison: 1d4 at rank 1, +1d4 every +2 ranks
    'Puff of Poison': { formula: '1d4', type: 'poison', increment: '1d4', onFailure: true },
    // (rank-3)d6 persistent fire: 2d6 at rank 5, +1d6 per rank
    'Divine Immolation': { formula: '2d6', type: 'fire', increment: '1d6', onFailure: true },
    // (rank-3)d6 persistent cold: 1d6 at rank 4, +1d6 per rank
    'Glimpse the Netherworld': { formula: '1d6', type: 'cold', increment: '1d6', onFailure: true },
};

/**
 * B250 (lotto D5, 2026-11-22): persistent damage that depends on the outcome of the attack or of the saving throw (or on a
 * condition of the target) and that Foundry writes only in the description. Like `onFailure` above it is NEVER part of `damage`:
 * the loader stores it in `LoadedSpell.conditionalPersistent`, the dice window gives it its own button (never in the base roll)
 * and the target conditions stay a note next to the button (the roll is never blocked by them).
 */
export type PersistentTrigger = 'failure' | 'criticalFailure' | 'criticalHit' | 'hit' | 'success' | 'always';

export interface ConditionalPersistent {
    /** Persistent damage at the spell's base rank, e.g. "1d6" or "1" */
    formula: string;
    type: string;
    /** Outcome that deals it (`always`: no outcome gate, only the note says when) */
    on: PersistentTrigger;
    /** Increase per heightening interval; absent: it does not grow with the rank */
    increment?: string;
    /** Ranks per increase; absent: the spell's own heightening interval (1 if it has none) */
    interval?: number;
    /** Fixed ranks (Blazing Blade, Scouring Pulse, Rose's Thorns): key = first rank with that damage; below the lowest key there is none. Replaces formula/increment */
    byRank?: Record<number, string>;
    /** Condition on the target or on the effect, shown next to the button (never blocks the roll) */
    note?: { en: string; it: string };
}

/** Spells with no initial damage in `system.damage`: the persistent damage is all they deal, the description is NOT summed into a base roll */
export const SPELLS_PERSISTENT_ONLY: ReadonlySet<string> = new Set([
    'Comet Charge', 'Incendiary Aura', 'Cinder Swarm', 'Over the Coals', 'Enervation', 'Whispers of the Void', 'Reblooded',
    'Implement of Destruction', 'Weaponize Secret', 'Blood Infusion', 'Spellwrack', 'Elemental Confluence', 'Incarnate Wild Rose',
]);

/** Spells whose description has a different damage per mode (not a base roll): the description is not summed into one formula */
export const SPELLS_NO_DESCRIPTION_DAMAGE: ReadonlySet<string> = new Set(['Elemental Confluence']);

/** Foundry stores these partials as normal damage without the `persistent` category: the loader marks the listed damage types as persistent */
export const SPELL_PERSISTENT_MARK: Record<string, string[]> = {
    // "2d12 bludgeoning damage and 1d12 persistent bleed damage" (system.damage lists the bleed as plain damage)
    'Weight of the World': ['bleed'],
};

/** Elemental Confluence has no base roll (one damage per elemental): the others are written in the notes, to roll by hand */
const CONFLUENCE_OTHER = {
    en: 'Other elementals (roll by hand): Air 4d4 electricity (basic Reflex save); Metal 2d6 slashing (basic Reflex save); Water 4d6 bludgeoning (spell attack, doubled on a critical hit).',
    it: 'Altri elementali (da tirare a mano): Aria 4d4 elettricità (TS base su Riflessi); Metallo 2d6 taglienti (TS base su Riflessi); Acqua 4d6 contundenti (attacco con incantesimo, raddoppia sul critico).',
};

/**
 * Heightening of the plain damage that the description gives for the spells with no initial damage in the data (the dice of
 * `@Damage[…]` are static): increase per interval, from the spell's own rank. Weaponize Secret is a focus spell (rank from the level).
 */
export const SPELL_DESCRIPTION_DAMAGE_HEIGHTENING: Record<string, { increment: string; interval: number }> = {
    'Illusory Creature': { increment: '1d4', interval: 1 },
    'Elemental Breath': { increment: '1d10', interval: 1 },
    'Psychic Outburst': { increment: '1d10', interval: 1 },
    "Life's Flowing River": { increment: '1d6', interval: 1 },
    'Weaponize Secret': { increment: '2d6', interval: 1 }, // 7d6 mental, "Heightened (+1) The mental damage increases by 2d6"
    'Implement of Destruction': { increment: '1d6', interval: 2 }, // 2d6 mental on a success, "Heightened (+2) … by 1d6 on a success"
};

const living ={ en: 'only living creatures', it: 'solo creature viventi' };

export const SPELL_CONDITIONAL_PERSISTENT: Record<string, ConditionalPersistent[]> = {
    // ---- Solo su esito (critico / fallimento): il danno base non lo include ----
    // ceil(rank/2) persistent acid on a critical hit; +1 every +2 ranks (heightened 3rd, 5th, ...)
    'Acid Splash': [{ on: 'criticalHit', formula: '1', type: 'acid', increment: '1', interval: 2 }],
    // 1+floor((rank-1)/2) persistent acid on a critical failure; +1 every +2 ranks
    'Caustic Blast': [{ on: 'criticalFailure', formula: '1', type: 'acid', increment: '1', interval: 2 }],
    // 1d6+(rank-1)*2 persistent fire on a critical hit; +2 per rank
    'Scorching Blast': [{ on: 'criticalHit', formula: '1d6', type: 'fire', increment: '2', interval: 1 }],
    // 1d4+(rank-1) persistent electricity on a HIT against a metal target (text: "on a hit"; a critical hit doubles the initial damage, not this)
    'Shocking Grasp': [{ on: 'hit', formula: '1d4', type: 'electricity', increment: '1', interval: 1, note: { en: 'only against a target wearing metal armor or made of metal', it: "solo contro un bersaglio con armatura di metallo o fatto di metallo" } }],
    // rank d4 persistent spirit on a failure if the creature has the ooze, unholy or water trait (doubled on a critical failure); +1d4 per rank
    'Spray of Salt': [
        { on: 'failure', formula: '2d4', type: 'spirit', increment: '1d4', interval: 1, note: { en: 'only against creatures with the ooze, unholy or water trait', it: 'solo se il bersaglio è melma, sacrilego o acqua' } },
        { on: 'criticalFailure', formula: '4d4', type: 'spirit', increment: '2d4', interval: 1, note: { en: 'only against creatures with the ooze, unholy or water trait', it: 'solo se il bersaglio è melma, sacrilego o acqua' } },
    ],
    // rank persistent acid on a critical hit; +1 per rank
    'Camel Spit': [{ on: 'criticalHit', formula: '1', type: 'acid', increment: '1', interval: 1 }],
    // 1d6 persistent bleed on a critical failure; the persistent damage does not heighten
    'Coral Eruption': [{ on: 'criticalFailure', formula: '1d6', type: 'bleed' }],
    // (floor(rank/2)-1)d4 persistent slashing for a METAL creature that takes damage from the cloud; +1d4 every +2 ranks
    'Rust Cloud': [{ on: 'always', formula: '1d4', type: 'slashing', increment: '1d4', interval: 2, note: { en: 'only a metal creature that takes damage from the cloud', it: 'solo una creatura di metallo che subisce danno dalla nube' } }],
    // 1d4 persistent fire on a critical hit; +1d4 per rank
    'Ignition': [{ on: 'criticalHit', formula: '1d4', type: 'fire', increment: '1d4', interval: 1, note: { en: 'with the melee attack all the spell\'s damage dice become d6', it: "con l'attacco in mischia tutti i dadi di danno dell'incantesimo diventano d6" } }],
    // ceil(rank/2)d4 persistent electricity on a critical hit; +1d4 every +2 ranks
    'Live Wire': [{ on: 'criticalHit', formula: '1d4', type: 'electricity', increment: '1d4', interval: 2 }],
    // 1d4 persistent bleed on a critical hit; +1d4 per rank
    'Slashing Gust': [{ on: 'criticalHit', formula: '1d4', type: 'bleed', increment: '1d4', interval: 1 }],
    // 1d4 persistent bleed on a critical hit against a living creature; +1d4 per rank
    'Flense': [{ on: 'criticalHit', formula: '1d4', type: 'bleed', increment: '1d4', interval: 1, note: living }],
    // 1d4 persistent fire on a critical failure; +1d4 every +2 ranks
    'Ignite Fireworks': [{ on: 'criticalFailure', formula: '1d4', type: 'fire', increment: '1d4', interval: 2 }],
    // 5 persistent spirit on a critical hit; +1 per rank (the -1 status penalty to AC is not modelled)
    'Warshard Shot': [{ on: 'criticalHit', formula: '5', type: 'spirit', increment: '1', interval: 1 }],
    // 2d12 persistent acid on a failure, 4d12 on a critical failure; it does not heighten
    'Ray of Corruption': [
        { on: 'failure', formula: '2d12', type: 'acid' },
        { on: 'criticalFailure', formula: '4d12', type: 'acid' },
    ],
    // rank persistent vitality on a failed save, only against an undead target; +1 per rank
    'Soothing Mist': [{ on: 'failure', formula: '2', type: 'vitality', increment: '1', interval: 1, note: { en: 'only against an undead target', it: 'solo contro un bersaglio non morto' } }],
    // floor((rank-3)/2)d10 persistent force on a failed save, only for a creature that is not a native of the plane; +1d10 every +2 ranks
    'Unravel Existence': [{ on: 'failure', formula: '1d10', type: 'force', increment: '1d10', interval: 2, note: { en: 'only a creature that is not a native inhabitant of the plane', it: 'solo una creatura non nativa del piano' } }],
    // rank d12 persistent fire for the creatures marked by fire when you Fuel the spell; +1d12 per rank
    'Pyroclastic Truth': [{ on: 'always', formula: '1d12', type: 'fire', increment: '1d12', interval: 1, note: { en: 'only when you Fuel the spell, on the creatures marked by fire', it: "solo quando alimenti l'incantesimo (Fuel), sulle creature marcate dal fuoco" } }],
    // (rank-3)d6 persistent poison: Fortitude save of a breathing creature that starts its turn in the area; +1d6 per rank
    'Brimstone Rain': [{ on: 'failure', formula: '2d6', type: 'poison', increment: '1d6', interval: 1, note: { en: 'a separate Fortitude save at the start of its turn, only for breathing creatures in the area', it: "tiro salvezza su Tempra a parte a inizio turno, solo per creature che respirano nell'area" } }],

    // ---- Solo danno persistente, senza danno iniziale ----
    // 4d6 persistent acid on a hit with the Comet of Acid; the other elemental effects have no persistent damage
    'Comet Charge': [{ on: 'hit', formula: '4d6', type: 'acid', note: { en: 'only with the Comet of Acid', it: "solo con la Cometa d'acido" } }],
    // (ceil(rank/2)+1)d4 persistent fire each time a creature in the emanation takes fire damage; +1d4 every +2 ranks
    'Incendiary Aura': [{ on: 'always', formula: '2d4', type: 'fire', increment: '1d4', interval: 2, note: { en: 'each time a creature in the emanation takes fire damage', it: "ogni volta che una creatura nell'emanazione subisce danno da fuoco" } }],
    // 2d6 persistent fire for the Fire Ants (basic Reflex save; the outcome is not written in the text, so no outcome gate); it does not heighten
    'Cinder Swarm': [{ on: 'always', formula: '2d6', type: 'fire', note: { en: 'only with the fire ants (basic Reflex save: the text does not say which outcomes deal it)', it: 'solo con le formiche di fuoco (tiro salvezza base su Riflessi: il testo non dice quali esiti lo infliggono)' } }],
    // 3d8 void on a success (6d8 on a failure and a critical failure), only if the target does not comply by the end of its next turn
    'Over the Coals': [
        { on: 'success', formula: '3d8', type: 'void', note: { en: 'only if the target does not comply by the end of its next turn', it: 'solo se il bersaglio non obbedisce entro la fine del suo turno successivo' } },
        { on: 'failure', formula: '6d8', type: 'void', note: { en: 'only if the target does not comply', it: 'solo se il bersaglio non obbedisce' } },
        { on: 'criticalFailure', formula: '6d8', type: 'void', note: { en: 'only if the target does not comply', it: 'solo se il bersaglio non obbedisce' } },
    ],
    // floor(rank/2)d8 void on a success, floor(rank/2)*2 d8 on a failure and a critical failure; +1d8 (success) / +2d8 every +2 ranks
    'Enervation': [
        { on: 'success', formula: '2d8', type: 'void', increment: '1d8', interval: 2 },
        { on: 'failure', formula: '4d8', type: 'void', increment: '2d8', interval: 2 },
        { on: 'criticalFailure', formula: '4d8', type: 'void', increment: '2d8', interval: 2 },
    ],
    'Whispers of the Void': [
        { on: 'success', formula: '2d8', type: 'void', increment: '1d8', interval: 2 },
        { on: 'failure', formula: '4d8', type: 'void', increment: '2d8', interval: 2 },
        { on: 'criticalFailure', formula: '4d8', type: 'void', increment: '2d8', interval: 2 },
    ],
    // 1d6 / 2d6 / 3d6 persistent acid on a success / failure / critical failure; it does not heighten
    'Reblooded': [
        { on: 'success', formula: '1d6', type: 'acid' },
        { on: 'failure', formula: '2d6', type: 'acid' },
        { on: 'criticalFailure', formula: '3d6', type: 'acid' },
    ],
    // persistent mental on a failure (2d6) and a critical failure (4d6); +1d6 / +2d6 every +2 ranks (the success deals plain mental damage)
    'Implement of Destruction': [
        { on: 'failure', formula: '2d6', type: 'mental', increment: '1d6', interval: 2 },
        { on: 'criticalFailure', formula: '4d6', type: 'mental', increment: '2d6', interval: 2 },
    ],
    // 1d6 persistent mental "from worry" on a critical failure
    'Weaponize Secret': [{ on: 'criticalFailure', formula: '1d6', type: 'mental', increment: '1', interval: 1 }],
    // persistent bleed: rank on a success, rank d6 on a failure, rank*2 d6 on a critical failure; +1 / +1d6 / +2d6 per rank
    'Blood Infusion': [
        { on: 'success', formula: '1', type: 'bleed', increment: '1', interval: 1 },
        { on: 'failure', formula: '1d6', type: 'bleed', increment: '1d6', interval: 1 },
        { on: 'criticalFailure', formula: '2d6', type: 'bleed', increment: '2d6', interval: 1 },
    ],
    // 2d12 persistent force on a success and a failure, 4d12 on a critical failure, each time the target is affected by a spell with a duration; it does not heighten
    'Spellwrack': [
        { on: 'success', formula: '2d12', type: 'force', note: { en: 'each time the target becomes affected by a spell with a duration', it: 'ogni volta che il bersaglio è influenzato da un incantesimo con durata' } },
        { on: 'failure', formula: '2d12', type: 'force', note: { en: 'each time the target becomes affected by a spell with a duration', it: 'ogni volta che il bersaglio è influenzato da un incantesimo con durata' } },
        { on: 'criticalFailure', formula: '4d12', type: 'force', note: { en: 'each time the target becomes affected by a spell with a duration', it: 'ogni volta che il bersaglio è influenzato da un incantesimo con durata' } },
    ],
    // Fire elemental: 1d6 persistent fire; Metal elemental: 1d6 persistent bleed on a critical failure of the basic Reflex save
    'Elemental Confluence': [
        { on: 'always', formula: '1d6', type: 'fire', note: { en: `only with the fire elemental, on those partially or entirely inside the confluence. ${CONFLUENCE_OTHER.en}`, it: `solo con l'elementale del fuoco, su chi è anche solo in parte dentro la confluenza. ${CONFLUENCE_OTHER.it}` } },
        { on: 'criticalFailure', formula: '1d6', type: 'bleed', note: { en: `only with the metal elemental (basic Reflex save). ${CONFLUENCE_OTHER.en}`, it: `solo con l'elementale del metallo (tiro salvezza base su Riflessi). ${CONFLUENCE_OTHER.it}` } },
    ],
    // Blood Pollen (Depart): max(2,floor(rank/2)-1)d6 persistent poison to the creatures still grabbed or restrained by the vines; +1d6 every +2 ranks
    'Incarnate Wild Rose': [{ on: 'always', formula: '2d6', type: 'poison', increment: '1d6', interval: 2, note: { en: 'only with Blood Pollen, on the creatures still grabbed or restrained by the vines', it: 'solo con il Polline di sangue, sulle creature ancora Afferrate o Trattenute dalle viti' } }],

    // ---- Intensificazione a ranghi fissi ----
    // Blazing Blade: none at ranks 2-3; 1d6 from the 4th, 2d6 from the 6th, 3d6 from the 8th
    'Blazing Blade': [{ on: 'criticalHit', formula: '1d6', type: 'spirit', byRank: { 4: '1d6', 6: '2d6', 8: '3d6' } }],
    // Scouring Pulse: 1d8 persistent vitality on a failure, 2d8 from the 8th (the text decides: the inline ternary says the opposite)
    'Scouring Pulse': [{ on: 'failure', formula: '1d8', type: 'vitality', byRank: { 5: '1d8', 8: '2d8' } }],
    // Rose's Thorns: 1d8 persistent bleed on a critical failure, 2d8 from the 9th
    "Rose's Thorns": [{ on: 'criticalFailure', formula: '1d8', type: 'bleed', byRank: { 6: '1d8', 9: '2d8' } }],

    // ---- Foundry lo scrive solo nel testo (in `system.damage` c'è altro) ----
    // 1 persistent fire (+1 every +2 ranks) for a creature that ends its turn in the area and fails the Reflex save (`system.damage` is the 1 fire per square of hazardous terrain)
    'Wildfire': [{ on: 'failure', formula: '1', type: 'fire', increment: '1', interval: 2, note: { en: 'a creature that ends its turn in the area', it: "una creatura che termina il turno nell'area" } }],
    // 1d8 persistent bleed from stage 3 of the draining growth disease (`system.damage` is the 3d8 piercing)
    'Blood Chestnuts': [{ on: 'always', formula: '1d8', type: 'bleed', note: { en: 'only at stage 3 of the draining growth disease', it: 'solo allo stadio 3 della malattia crescita prosciugante' } }],
};

/** Every conditional persistent of a spell: the `onFailure` entries of the first table (rank-by-rank increase as before) plus the second table */
export function getConditionalPersistentEntries(name: string): ConditionalPersistent[] {
    const legacy = SPELL_PERSISTENT_FROM_TEXT[name];
    const out: ConditionalPersistent[] = [];
    if (legacy?.onFailure) out.push({ on: 'failure', formula: legacy.formula, type: legacy.type, increment: legacy.increment });
    out.push(...(SPELL_CONDITIONAL_PERSISTENT[name] ?? []));
    return out;
}
