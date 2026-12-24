/**
 * Lotti dei TESTI italiani delle creature (docs/report/lotti-testi-creature.md): sei lotti (1-6), ciascuno in tre sotto-lotti (a, b, c) di circa
 * 30.000 parole, ciascun sotto-lotto con i PROPRI file nuovi, così più sessioni traducono in parallelo senza toccare lo stesso file.
 * FOGLIA (nessun import): tabelle e funzioni pure, usate da test, guardie e script di estrazione, mai dall'app.
 *
 * Cosa si traduce: le DESCRIZIONI delle creature (`monster.description`) e i testi delle capacità che nessun file ha ancora (pochissimi).
 *
 * Criterio: il bestiario/avventura (`pack` Foundry) della creatura. Così chi traduce un'avventura tiene gli stessi nomi di PNG e luoghi per tutto il
 * lotto. L'ordine dei pack dentro un lotto è quello della tabella; dentro un pack, per livello e nome. Un testo usato da creature di lotti diversi
 * va al lotto più basso (la prima creatura in quell'ordine). I sotto-lotti sono intervalli di (pack, livello) fissati qui (non dipendono da quanto
 * è già tradotto): le soglie in `CREATURE_TEXT_SUBLOT_STARTS` sono l'inizio dei sotto-lotti b e c.
 */

/** I pack di ogni lotto, nell'ordine di lavoro. Un pack nuovo nei dati va aggiunto qui: lo pretende `creatureTextLots.table.test.ts`. */
export const CREATURE_TEXT_LOT_PACKS: Readonly<Record<number, readonly string[]>> = {
    // Monster Core 1 e qualche raccolta piccola
    1: ['pathfinder-monster-core', 'pathfinder-dark-archive', 'war-of-immortals-bestiary', 'battlecry-bestiary', 'blog-bestiary', 'one-shot-bestiary', 'npc-gallery'],
    // Monster Core 2 e Bestiary
    2: ['pathfinder-monster-core-2', 'pathfinder-bestiary'],
    // Bestiary 2 e 3, NPC Core, Howl of the Wild, PFS stagioni 1, 2 e 7
    3: ['pathfinder-bestiary-2', 'pathfinder-bestiary-3', 'pathfinder-npc-core', 'howl-of-the-wild-bestiary', 'pfs-season-1-bestiary', 'pfs-season-2-bestiary', 'pfs-season-7-bestiary'],
    // Lost Omens e manuali di ambientazione, PFS stagioni 4 e 5
    4: ['lost-omens-bestiary', 'book-of-the-dead-bestiary', 'rage-of-elements-bestiary', 'gatewalkers-bestiary', 'myth-speaker-bestiary', 'curtain-call-bestiary', 'pfs-season-5-bestiary', 'pfs-season-4-bestiary'],
    // Avventure (prima parte)
    5: ['kingmaker-bestiary', 'season-of-ghosts-bestiary', 'blood-lords-bestiary', 'extinction-curse-bestiary', 'stolen-fate-bestiary', 'abomination-vaults-bestiary', 'strength-of-thousands-bestiary', 'sky-kings-tomb-bestiary', 'revenge-of-the-runelords-bestiary'],
    // Avventure (seconda parte, singole e piccole) e PFS stagioni 3 e 6
    6: ['wardens-of-wildwood-bestiary', 'shades-of-blood-bestiary', 'spore-war-bestiary', 'fists-of-the-ruby-phoenix-bestiary', 'outlaws-of-alkenstar-bestiary', 'age-of-ashes-bestiary', 'prey-for-death-bestiary', 'triumph-of-the-tusk-bestiary', 'seven-dooms-for-sandpoint-bestiary', 'menace-under-otari-bestiary', 'quest-for-the-frozen-flame-bestiary', 'claws-of-the-tyrant-bestiary', 'crown-of-the-kobold-king-bestiary', 'rusthenge-bestiary', 'agents-of-edgewatch-bestiary', 'shadows-at-sundown-bestiary', 'troubles-in-otari-bestiary', 'the-enmity-cycle-bestiary', 'standalone-adventures', 'fall-of-plaguestone', 'night-of-the-gray-death-bestiary', 'the-slithering-bestiary', 'malevolence-bestiary', 'pfs-season-6-bestiary', 'pfs-season-3-bestiary', 'pfs-introductions-bestiary'],
};

/** Inizio dei sotto-lotti b e c di ogni lotto: (pack, livello) della prima creatura del sotto-lotto. Misurati il 2026-12-06 per avere ~30.000 parole ciascuno. */
export const CREATURE_TEXT_SUBLOT_STARTS: Readonly<Record<number, readonly [readonly [string, number], readonly [string, number]]>> = {
    1: [['pathfinder-monster-core', 4], ['pathfinder-monster-core', 9]],
    2: [['pathfinder-monster-core-2', 5], ['pathfinder-monster-core-2', 18]],
    3: [['pathfinder-bestiary-3', 3], ['pathfinder-npc-core', 2]],
    4: [['book-of-the-dead-bestiary', 9], ['myth-speaker-bestiary', 4]],
    5: [['season-of-ghosts-bestiary', 13], ['abomination-vaults-bestiary', 6]],
    6: [['outlaws-of-alkenstar-bestiary', 1], ['quest-for-the-frozen-flame-bestiary', 2]],
};

export const CREATURE_TEXT_LOTS = [1, 2, 3, 4, 5, 6] as const;
export const CREATURE_TEXT_SUBLOT_LETTERS = ['a', 'b', 'c'] as const;
export type CreatureTextSublotLetter = typeof CREATURE_TEXT_SUBLOT_LETTERS[number];

/** Nomi dei file nuovi: `n1a-01.it.json` (lotto 1, sotto-lotto a, file 01), in `creatures-descriptions/` e `creatures-tranche-texts/`. */
export const CREATURE_TEXT_LOT_FILE_RE = /^n([1-6])([abc])-(\d{2})\.it\.json$/;

const packOrder: string[] = CREATURE_TEXT_LOTS.flatMap(lot => [...CREATURE_TEXT_LOT_PACKS[lot]]);
const lotByPack = new Map<string, number>(CREATURE_TEXT_LOTS.flatMap(lot => CREATURE_TEXT_LOT_PACKS[lot].map(pack => [pack, lot] as [string, number])));

/** Lotto (1-6) di un pack, `undefined` se il pack non è in tabella. */
export function creatureTextLotOfPack(pack: string): number | undefined {
    return lotByPack.get(pack);
}

/** Posizione di un pack nell'ordine di lavoro (-1 se manca). */
export function creatureTextPackOrder(pack: string): number {
    return packOrder.indexOf(pack);
}

export interface CreatureTextLotRef {
    id: string;
    name: string;
    level: number;
    pack: string;
}

/** Ordine di lavoro: lotto, pack nell'ordine della tabella, livello, nome, id. */
export function compareCreatureTextOrder(a: CreatureTextLotRef, b: CreatureTextLotRef): number {
    return (creatureTextLotOfPack(a.pack) ?? 99) - (creatureTextLotOfPack(b.pack) ?? 99)
        || creatureTextPackOrder(a.pack) - creatureTextPackOrder(b.pack)
        || a.level - b.level
        || a.name.localeCompare(b.name)
        || a.id.localeCompare(b.id);
}

/** Sotto-lotto («a», «b», «c») di una creatura del lotto, `undefined` se il pack non è in tabella. */
export function creatureTextSublotOf(creature: CreatureTextLotRef): CreatureTextSublotLetter | undefined {
    const lot = creatureTextLotOfPack(creature.pack);
    if (lot === undefined) return undefined;
    const here = [creatureTextPackOrder(creature.pack), creature.level] as const;
    const starts = CREATURE_TEXT_SUBLOT_STARTS[lot].map(([pack, level]) => [creatureTextPackOrder(pack), level] as const);
    const reached = starts.filter(([order, level]) => here[0] > order || (here[0] === order && here[1] >= level)).length;
    return CREATURE_TEXT_SUBLOT_LETTERS[reached];
}

/** Chiave di un sotto-lotto: «1a», «6c». */
export function creatureTextSublotKey(creature: CreatureTextLotRef): string | undefined {
    const lot = creatureTextLotOfPack(creature.pack);
    const sub = creatureTextSublotOf(creature);
    return lot === undefined || sub === undefined ? undefined : `${lot}${sub}`;
}

/** «3», «3b» → { lot: 3, sub: undefined | 'b' }; `null` se non è un lotto valido. */
export function parseCreatureTextLotKey(key: string): { lot: number; sub?: CreatureTextSublotLetter } | null {
    const m = /^([1-6])([abc])?$/.exec(key.trim());
    return m ? { lot: Number(m[1]), sub: m[2] as CreatureTextSublotLetter | undefined } : null;
}

/** Parole di un testo (pezzi separati da spazi), come nel conteggio del report. */
export function countWords(text: string): number {
    return (text.match(/\S+/g) ?? []).length;
}
