/**
 * Regole delle evocazioni (incantesimi col tratto `summon`): livello massimo della creatura per rango e filtro
 * delle creature ammesse nell'archivio. Solo funzioni pure; nessun dato di personaggio.
 *
 * Fonte: Player Core p. 360 (tratto summon: «the creature must be common ... the highest level of creature the spell
 * can summon depends on the rank of the spell»). Analisi: docs/analisi/evocazioni.md.
 */
import type { CreatureIndexEntry } from '../data/creatureIndex';
import { compareCreatures } from '../services/creatureSearch';
import { SUMMON_SPELL_RULES, getSummonRuleForSpell, getSummonSpellRule, summonSpellSlug, type SummonNote, type SummonSpellRule } from './summonSpellTable';

/** Rango dell'incantesimo -> livello massimo della creatura (Player Core p. 360). */
export const SUMMON_MAX_LEVEL_BY_RANK: Readonly<Record<number, number>> = Object.freeze({
    1: -1, 2: 1, 3: 2, 4: 3, 5: 5, 6: 7, 7: 9, 8: 11, 9: 13, 10: 15,
});

/** Livello massimo della creatura per il rango. Un rango fuori da 1-10 (o non numerico) si porta al limite piu' vicino. */
export function maxSummonLevel(rank: number): number {
    const raw = Number.isFinite(rank) ? Math.floor(rank) : 1;
    return SUMMON_MAX_LEVEL_BY_RANK[Math.min(10, Math.max(1, raw))];
}

export const SUMMON_ELEMENTS = ['air', 'earth', 'fire', 'water', 'metal', 'wood'] as const;
export type SummonElement = typeof SUMMON_ELEMENTS[number];

// Tabella e riconoscimento degli incantesimi: nel modulo foglia (senza dipendenze), riesportati per i lettori di qui
export { SUMMON_SPELL_RULES, getSummonRuleForSpell, getSummonSpellRule, summonSpellSlug };
export type { SummonNote, SummonSpellRule };

/** Come il selettore si apre da una riga di incantesimo innato: incantesimo e (se la fonte lo fissa) rango ed elemento. */
export interface InnateSummonLaunch {
    rule: SummonSpellRule;
    /** La riga è di un oggetto del giocatore (aggiunta dalla scheda degli innati). */
    itemGrantKey?: string;
    /** Rango della fonte innata (heightenedRank fisso, altrimenti il rango dell'incantesimo), almeno il minimo della regola. */
    rank: number;
    /** Sempre vero: una riga innata si lancia al rango della riga (heightenedRank o rango dell'incantesimo), il selettore non lo lascia cambiare. */
    rankFixed: true;
    /** Elemento fissato dal talento ancestrale «Summon <Elemento> Elemental». */
    element?: SummonElement;
    /** Tratti che la fonte impone alle creature (Devil Allies: solo diavoli). */
    requiredTraits?: string[];
}

/** Devil Allies (Hellfire Dispatches): «you can summon only creatures that have the devil trait» */
const DEVIL_FEAT_SOURCE_RE = /\bDevil Allies\b/;

const ELEMENT_FEAT_SOURCE_RE = /\bSummon (Air|Earth|Fire|Water|Metal|Wood) Elemental\b/i;

/**
 * Riga innata -> parametri del selettore «Evoca…», oppure undefined se l'incantesimo non e' un summon che sceglie una creatura.
 * `source` e' il nome della fonte salvato nella riga (per i talenti: «Summon Air Elemental (Evocare ...)»): da li' l'elemento.
 */
export function getInnateSummonLaunch(row: {
    spell: { name: string; traits?: readonly string[]; rank: number };
    heightenedRank?: number;
    source?: string;
}): InnateSummonLaunch | undefined {
    const rule = getSummonRuleForSpell(row.spell);
    if (!rule) return undefined;
    const hasHeightened = row.heightenedRank !== undefined && row.heightenedRank > 0;
    const rank = Math.min(10, Math.max(rule.minRank, hasHeightened ? row.heightenedRank! : row.spell.rank));
    const match = rule.notes.includes('elementChoice') ? ELEMENT_FEAT_SOURCE_RE.exec(row.source ?? '') : null;
    const element = match ? (match[1].toLowerCase() as SummonElement) : undefined;
    const requiredTraits = DEVIL_FEAT_SOURCE_RE.test(row.source ?? '') ? ['devil'] : undefined;
    return { rule, rank, rankFixed: true, ...(element ? { element } : {}), ...(requiredTraits ? { requiredTraits } : {}) };
}

/** Rango iniziale del selettore aperto dal pannello Pet: il rango piu' alto con slot del personaggio, ma almeno il minimo dell'incantesimo (max 10). */
export function defaultSummonRank(character: { spellcasting?: { spellSlots?: Record<number, { max: number } | undefined> } }, slug: string): number {
    const slots = character.spellcasting?.spellSlots ?? {};
    const highest = Object.entries(slots).reduce((max, [rank, slot]) => (slot && slot.max > 0 && Number(rank) > max ? Number(rank) : max), 0);
    return Math.min(10, Math.max(getSummonSpellRule(slug)?.minRank ?? 1, highest));
}

export interface SummonFilterOptions {
    /** Elemento fissato (Summon Elemental dei talenti ancestrali, o scelta del giocatore): la creatura ha quel tratto. */
    element?: SummonElement;
    /** Altri tratti obbligatori (Summon Nephilim Kin: il tratto della propria stirpe, es. `angel`). */
    requiredTraits?: readonly string[];
}

/** Voce comune e non variante Weak/Elite: gli aggiustamenti sono una scelta a parte (monsterAdjustments). */
export function isBaseCommon(entry: CreatureIndexEntry): boolean {
    return entry.rarity === 'common' && !/^(weak|elite)\s/i.test(entry.name);
}

/** Stesso nome (senza maiuscole): resta una sola voce, preferendo la Remaster; a parita' resta la prima. */
export function dedupeByName(entries: readonly CreatureIndexEntry[]): CreatureIndexEntry[] {
    const byName = new Map<string, CreatureIndexEntry>();
    for (const entry of entries) {
        const key = entry.name.trim().toLowerCase();
        const kept = byName.get(key);
        if (!kept || (!kept.remaster && entry.remaster)) byName.set(key, entry);
    }
    return [...byName.values()];
}

/**
 * Solo per l'ELENCO mostrato dal selettore (B509): «Zephyr Hawk (BB)» (Beginner Box) accanto a «Zephyr Hawk» sembra un doppione,
 * quindi la variante «(BB)» si nasconde quando la creatura senza suffisso è già nell'elenco. Resta fuori da `filterSummonCandidates`:
 * il test dei testi evocazioni (e ogni altro lettore) continua a vedere tutte le creature con le loro traduzioni.
 */
export function hideBeginnerBoxTwins<T extends { name: string }>(entries: readonly T[]): T[] {
    const names = new Set(entries.map(entry => entry.name.trim().toLowerCase()));
    return entries.filter(entry => {
        const base = entry.name.trim().replace(/\s*\(BB\)\s*$/i, '');
        return base === entry.name.trim() || !names.has(base.toLowerCase());
    });
}

/**
 * Creature che l'incantesimo `spellSlug`, lanciato al rango `rank`, puo' evocare: comuni, di livello <= massimo del rango,
 * con i tratti della regola (e quelli richiesti dalle opzioni), senza varianti Weak/Elite e senza duplicati di nome
 * (Remaster preferita). Ordine: livello, poi nome. Slug sconosciuto o rango sotto il minimo: elenco vuoto.
 */
export function filterSummonCandidates(
    entries: readonly CreatureIndexEntry[],
    spellSlug: string,
    rank: number,
    options: SummonFilterOptions = {},
): CreatureIndexEntry[] {
    const rule = getSummonSpellRule(spellSlug);
    if (!rule || !Number.isFinite(rank) || Math.floor(rank) < rule.minRank) return [];
    const effectiveRank = rule.levelRankCap ? Math.min(Math.floor(rank), rule.levelRankCap) : rank;
    const maxLevel = maxSummonLevel(effectiveRank);
    const required = [...(rule.allTraits ?? []), ...(options.element ? [options.element] : []), ...(options.requiredTraits ?? [])];
    const matching = entries.filter(entry =>
        isBaseCommon(entry) &&
        entry.level <= maxLevel &&
        rule.anyTraits.some(trait => entry.traits.includes(trait)) &&
        required.every(trait => entry.traits.includes(trait)),
    );
    return dedupeByName(matching).sort(compareCreatures);
}
