/**
 * Oggetti che evocano una creatura FISSA (lotto E5). Le creature si leggono dall'archivio (`creatureIndex`, id = slug del file).
 * Chiavi: `_id` Foundry dell'oggetto (come `EquippedItem.id`); il riconoscimento accetta anche lo slug del nome, perche' alcuni
 * percorsi salvano lo slug (vedi AGENTS.md, «Feat / item identifiers»).
 *
 * Fonti (descrizioni complete lette nei JSON di `src/data/pf2e/equipment`):
 * - Viper Arrow (4): «the arrow transforms into a Viper ... acts at the end of your turn, even though you didn't use the Sustain a Spell
 *   action ... The viper vanishes after 1 minute or when slain». Munizione consumabile: l'oggetto si consuma.
 * - Wand of the Ash Puppet (14): «you animate that creature's ashes into a Sulfur Zombie ... gains the minion and summoned traits ...
 *   crumbles into inanimate ash when reduced to 0 Hit Points or after 1 minute». Solo dopo che Disintegrate riduce in cenere una creatura
 *   vivente: l'app non lo verifica (lo decide il giocatore). La bacchetta non si consuma qui (l'uso giornaliero lo gestisce il giocatore).
 * - Beastmaster's Sigil / Greater / Major (5/7/9): «You cast 2nd/3rd/4th-rank Summon Animal to summon a [animale] (armor), [animale] (melee
 *   weapon), or [animale] (ranged weapon)»; una volta al giorno. L'animale dipende da dove si applica il disco: si sceglie tra i tre.
 *   E' un vero Summon Animal: durata sostenuta, rango fisso della versione. E' un cuore incantato: solo applicato, e solo l'animale del suo ospite.
 * - Bag of Cats (8): «You cast a 3rd-rank Summon Animal to produce a Leopard»; una volta al giorno.
 * - Elemental Gem (10): «casting a 5th-rank Summon Elemental»; il colore della gemma decide quale dei quattro elementali viventi. Consumabile.
 * - Wyrm Claw (12) / Greater (16): «you must choose metallic dragons» (ottone, bronzo, rame, argento, oro); Summon Dragon una volta al giorno,
 *   di rango 5 e 7. Il drago metallico di livello più basso è di livello 7: l'artiglio base non ha candidati. Wyrm Spindle (remaster) non restringe.
 * - The Hollow Star: «This works like Summon Animal, except you summon a common creature that has the aberration trait and whose level is
 *   3 or lower»; una volta al giorno.
 * Con `spellSlug` l'oggetto lancia un incantesimo che sta anche tra le sue righe: l'elenco delle evocazioni offre questa fonte ristretta
 * al posto dell'incantesimo libero.
 */
export type SummonItemVariant = 'armor' | 'melee' | 'ranged';

export interface SummonItemCreature {
    /** Id nell'archivio creature (slug, es. 'viper'). */
    creatureId: string;
    /** Dove si applica il sigillo per ottenere questa creatura. */
    variant?: SummonItemVariant;
}

export interface SummonItemSource {
    /** Slug dell'oggetto (stabile; finisce in `SummonData.sourceId`). */
    slug: string;
    /** Nome inglese (come nei dati). */
    name: string;
    /** `_id` Foundry. */
    itemId: string;
    /** Rango dell'incantesimo evocatore (Summon Animal del sigillo); 0 = l'oggetto non e' un incantesimo e non c'e' rango. */
    castRank: number;
    /** Una o piu' creature: con piu' voci si sceglie (sigillo). Assente: una creatura comune col tratto `trait` fino a `maxLevel`. */
    creatures?: readonly SummonItemCreature[];
    trait?: string;
    maxLevel?: number;
    /** L'incantesimo di evocazione che l'oggetto lancia: l'elenco offre questa fonte al posto della riga libera. */
    spellSlug?: string;
    /** Durata sostenuta (incantesimo): va sostenuta ogni turno. Senza, la creatura agisce a fine turno dell'evocatore o e' un minion comandato. */
    requiresSustain: boolean;
    /** Durata in round (10 = 1 minuto). */
    durationRounds: number;
    /** L'attivazione consuma una unita' dell'oggetto. */
    consumes: boolean;
    /** Chiave i18n della nota mostrata nel selettore (regola dell'oggetto che l'app non applica da sola). */
    noteKey: string;
}

export const SUMMON_ITEM_SOURCES: readonly SummonItemSource[] = [
    {
        slug: 'viper-arrow', name: 'Viper Arrow', itemId: 'ilB279mxqXnlaSFj', castRank: 0,
        creatures: [{ creatureId: 'viper' }], requiresSustain: false, durationRounds: 10, consumes: true,
        noteKey: 'summonSource.note.viperArrow',
    },
    {
        slug: 'wand-of-the-ash-puppet', name: 'Wand of the Ash Puppet', itemId: 'JzGuXGSjsfWDMu7P', castRank: 0,
        creatures: [{ creatureId: 'sulfur-zombie' }], requiresSustain: false, durationRounds: 10, consumes: false,
        noteKey: 'summonSource.note.ashPuppet',
    },
    {
        slug: 'beastmasters-sigil', name: "Beastmaster's Sigil", itemId: 'JWFR4O5V06UUvx6W', castRank: 2, spellSlug: 'summon-animal',
        creatures: [
            { creatureId: 'hunting-spider', variant: 'armor' },
            { creatureId: 'wolf', variant: 'melee' },
            { creatureId: 'vampire-bat-swarm', variant: 'ranged' },
        ],
        requiresSustain: true, durationRounds: 10, consumes: false, noteKey: 'summonSource.note.sigil',
    },
    {
        slug: 'beastmasters-sigil-greater', name: "Beastmaster's Sigil (Greater)", itemId: 'fWgH0JxNCOpI7SVr', castRank: 3, spellSlug: 'summon-animal',
        creatures: [
            { creatureId: 'giant-monitor-lizard', variant: 'armor' },
            { creatureId: 'boar', variant: 'melee' },
            { creatureId: 'giant-bat', variant: 'ranged' },
        ],
        requiresSustain: true, durationRounds: 10, consumes: false, noteKey: 'summonSource.note.sigil',
    },
    {
        slug: 'beastmasters-sigil-major', name: "Beastmaster's Sigil (Major)", itemId: 'ZxOoQ4cHfJXXbP9F', castRank: 4, spellSlug: 'summon-animal',
        creatures: [
            { creatureId: 'giant-scorpion', variant: 'armor' },
            { creatureId: 'dire-wolf', variant: 'melee' },
            { creatureId: 'fen-mosquito-swarm', variant: 'ranged' },
        ],
        requiresSustain: true, durationRounds: 10, consumes: false, noteKey: 'summonSource.note.sigil',
    },
    // «When you summon dragons using the claw, you must choose metallic dragons» (Treasure Vault, pre-remaster)
    {
        slug: 'wyrm-claw', name: 'Wyrm Claw', itemId: 'r81OfbBRPTXi0Fwd', castRank: 5, spellSlug: 'summon-dragon',
        creatures: [], requiresSustain: true, durationRounds: 10, consumes: false, noteKey: 'summonSource.note.wyrmClawLow',
    },
    {
        slug: 'wyrm-claw-greater', name: 'Wyrm Claw (Greater)', itemId: 'lSpoAPC5VeGcSoDG', castRank: 7, spellSlug: 'summon-dragon',
        creatures: [
            { creatureId: 'brass-dragon-young' }, { creatureId: 'brass-dragon-young-spellcaster' },
            { creatureId: 'copper-dragon-young' }, { creatureId: 'copper-dragon-young-spellcaster' },
            { creatureId: 'bronze-dragon-young' }, { creatureId: 'bronze-dragon-young-spellcaster' },
        ],
        requiresSustain: true, durationRounds: 10, consumes: false, noteKey: 'summonSource.note.wyrmClaw',
    },
    {
        slug: 'elemental-gem', name: 'Elemental Gem', itemId: 'TgZdamADHuaKyriW', castRank: 5, spellSlug: 'summon-elemental',
        creatures: [{ creatureId: 'living-whirlwind' }, { creatureId: 'living-landslide' }, { creatureId: 'living-wildfire' }, { creatureId: 'living-waterfall' }],
        requiresSustain: true, durationRounds: 10, consumes: true, noteKey: 'summonSource.note.elementalGem',
    },
    {
        slug: 'bag-of-cats', name: 'Bag of Cats', itemId: 'kJSB09q2KTAcWZy9', castRank: 3, spellSlug: 'summon-animal',
        creatures: [{ creatureId: 'leopard' }], requiresSustain: true, durationRounds: 10, consumes: false,
        noteKey: 'summonSource.note.bagOfCats',
    },
    {
        slug: 'the-hollow-star', name: 'The Hollow Star', itemId: 'MPwrN4KBPycME0tl', castRank: 1, spellSlug: 'summon-animal',
        trait: 'aberration', maxLevel: 3, requiresSustain: true, durationRounds: 10, consumes: false,
        noteKey: 'summonSource.note.hollowStar',
    },
];

/** Fonte dell'oggetto dal suo id (`_id` Foundry o slug); undefined se l'oggetto non evoca. */
export function findSummonItemSource(itemId: string): SummonItemSource | undefined {
    return SUMMON_ITEM_SOURCES.find(source => source.itemId === itemId || source.slug === itemId);
}
