import type { ItemFrequency, ItemRune, ItemSpellUse, ItemSummonElement, SpellGrantingItem } from '../spellGrantingItems';

/**
 * Items that cast spells, registered by category (one file each, so that different work lots do not touch the same file).
 * The guard `itemSpells.census.test.ts` reads the same categories: registered, excluded with a reason, or still to do (pending/*.json).
 */

/** One spell the item casts */
export interface CastSpellDef {
    spellId: string;
    /** The cast is written in another item's description (Wayfinder variants: the Wayfinder's Light): the guard reads that one (activationText.ts) */
    textFromItem?: string;
    /** The rank the description states; with none, the spell's lowest (GM Core). Cantrips: 0 */
    rank: number;
    frequency: ItemFrequency;
    /** «at the same rank as your champion focus spells»: half the character level rounded up, at least `rank` */
    focusRank?: boolean;
    /** The activation is only for a champion with this cause («Redeemer Wielder») */
    cause?: 'redemption';
    /** The activation borrows the spell but nothing of it is rolled (Guardian Shield: its guardian «can't attack»): no damage on the row, no dice window */
    noRolls?: boolean;
    /** Casts per period, when not one («twice per day») */
    uses?: number;
    usesWith?: ItemSpellUse['usesWith'];
    /** The spells with the same key share one use («casts X or Y») */
    useKey?: string;
    /** The summon only calls creatures of this element */
    summonElement?: ItemSummonElement;
    /** «a spell rank equal to half your level»: half the character level rounded down, at least `rank` */
    halfLevel?: boolean;
    /** «If you can cast spells higher than Nth level, … half your level rounded up»: only with spell slots above `rank` */
    casterHeighten?: boolean;
    /** The item gives this spell only from this character level (The Sickness: Spiritual Epidemic from 15th) */
    minLevel?: number;
    /** Spell ranks per period instead of casts (ItemSpellUse.rankPool) */
    rankPool?: number;
    /** Only while one of these items is also invested (ItemSpellUse.onlyWith) */
    onlyWith?: ItemSpellUse['onlyWith'];
    /** An aeon stone's resonant power (ItemSpellUse.resonant) */
    resonant?: boolean;
}

export interface CastItemDef {
    /** Foundry _id of the item */
    id: string;
    name: string;
    casts: [CastSpellDef, ...CastSpellDef[]];
    /** A weapon, shield or armor: works only while wielded, held as the shield or worn (utils/itemInUse.ts) */
    inUse?: boolean;
    /** «can be Activated only if you wield two of them»: two copies in use, one row and one use for both */
    pair?: boolean;
    /** Works only while invested */
    invested?: boolean;
    /** A consumable: using it takes one off the stack */
    consumed?: boolean;
    /** «Activate—Cast a Spell»: a spellcasting class feature is needed (or Trick Magic Item) */
    needsSpellcasting?: boolean;
    /** Attack modifier and DCs the description prints */
    printedStats?: SpellGrantingItem['printedStats'];
    /** A property rune: the rows are on the weapon or armor it is etched on */
    rune?: ItemRune;
    /** The rows need these items affixed too (_id) */
    needsAffixed?: string[];
    note: string;
    noteIt: string;
}

export interface ItemSpellCategory {
    items: CastItemDef[];
    /** Item name → why it is never registered */
    excluded: Record<string, string>;
    /** Registered item name → why some of its «cast» sentences are not rows to cast */
    otherCasts: Record<string, string>;
    /** «Item → Spell» of a registered item → why that spell the text names is not a row to cast (the others of the item stay checked) */
    notRows?: Record<string, string>;
    /** «Item → Spell» for which the description states no rank: registered at the spell's lowest */
    noRankInText?: string[];
    /** «Item → Spell» → why rank or frequency differ from what the guard reads (activationText.ts): what the text says, checked by hand */
    checkedByHand?: Record<string, string>;
}

/** The item casts the spell itself: it is a row of the item and never joins the known spells */
export function buildCastItem(d: CastItemDef): SpellGrantingItem {
    // A spell listed again is another row of the same item, at its own rank and with its own uses
    const first = d.casts.filter((c, i) => d.casts.findIndex(o => o.spellId === c.spellId) === i);
    const again = d.casts.filter(c => !first.includes(c));
    const [main, ...others] = first;
    const elements = Object.fromEntries(d.casts.flatMap(c => (c.summonElement ? [[c.spellId, c.summonElement]] : [])));
    const use = (c: CastSpellDef) => ({
        frequency: c.frequency, ...(c.uses ? { uses: c.uses } : {}), ...(c.usesWith ? { usesWith: c.usesWith } : {}),
        ...(c.rankPool ? { rankPool: c.rankPool } : {}), ...(c.onlyWith ? { onlyWith: c.onlyWith } : {}), ...(c.resonant ? { resonant: true } : {}),
    });
    return {
        id: d.id,
        name: d.name,
        choiceLabel: 'Spell',
        choiceLabelIt: 'Incantesimo',
        frequency: main.frequency,
        requiresInvestment: !!d.invested,
        listOnly: true,
        ...(d.inUse ? { inUse: true } : {}),
        ...(d.pair ? { pair: true } : {}),
        ...(d.consumed ? { consumed: true } : {}),
        ...(d.needsSpellcasting ? { needsSpellcasting: true } : {}),
        ...(d.printedStats ? { printedStats: d.printedStats } : {}),
        ...(d.rune ? { rune: d.rune } : {}),
        ...(d.needsAffixed ? { needsAffixed: d.needsAffixed } : {}),
        choices: [{
            value: 'fixed',
            label: 'Granted spell',
            labelIt: 'Incantesimo concesso',
            spellId: main.spellId,
            extraSpellIds: others.map(c => c.spellId),
            spellRank: main.rank,
            spellRanks: Object.fromEntries(first.map(c => [c.spellId, c.rank])),
            ...(first.some(c => c.halfLevel) ? { halfLevelSpellIds: first.filter(c => c.halfLevel).map(c => c.spellId) } : {}),
            spellUses: Object.fromEntries(first.map(c => [c.spellId, { ...use(c), ...(c.useKey ? { useKey: c.useKey } : {}) }])),
            ...(again.length ? { moreRows: again.map(c => ({ spellId: c.spellId, rank: c.rank, ...use(c), useKey: c.useKey ?? `${c.spellId}@${c.rank}` })) } : {}),
            ...(Object.keys(elements).length ? { summonElements: elements } : {}),
            noLegacyCleanup: true,
            description: d.note,
            descriptionIt: d.noteIt,
            ...(d.casts.some(c => c.focusRank) ? { focusRankSpellIds: d.casts.filter(c => c.focusRank).map(c => c.spellId) } : {}),
            ...(d.casts.some(c => c.casterHeighten) ? { casterHeightenSpellIds: d.casts.filter(c => c.casterHeighten).map(c => c.spellId) } : {}),
            ...(d.casts.some(c => c.minLevel) ? { spellMinLevels: Object.fromEntries(d.casts.flatMap(c => (c.minLevel ? [[c.spellId, c.minLevel]] : []))) } : {}),
            ...(d.casts.some(c => c.noRolls) ? { noRollSpellIds: d.casts.filter(c => c.noRolls).map(c => c.spellId) } : {}),
            ...(d.casts.some(c => c.cause) ? { spellCauses: Object.fromEntries(d.casts.flatMap(c => (c.cause ? [[c.spellId, c.cause]] : []))) } : {}),
        }],
    };
}
