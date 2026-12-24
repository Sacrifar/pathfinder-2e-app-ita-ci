/**
 * Raccolta delle descrizioni delle creature dai dati (come le vede la resa: `foundryCreatureToGMMonster(...).description`).
 * La usano `scripts/extract-creature-descriptions.mjs` e il test delle chiavi orfane; NON è importata dall'app.
 */
import { getCreatureIndex, loadCreature, type CreatureIndexEntry } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from './foundryCreatureToGMMonster';
import { normalizeSummonText } from './creatureTextKey';
import { filterSummonCandidates } from './summonRules';

export interface CreatureDescriptionStat {
    /** Slug della (prima) creatura con questa descrizione. */
    id: string;
    name: string;
    level: number;
    source: string;
    /** Testo inglese (com'esce dal convertitore). */
    en: string;
}

export interface CreatureFilter {
    /** Solo gli animali evocabili (Summon Animal, rango 10): le 388 creature di D1-D5. */
    summonAnimals?: boolean;
    names?: readonly string[];
    minLevel?: number;
    maxLevel?: number;
    /** Titolo della pubblicazione, come nell'indice (es. 'Pathfinder Monster Core'). */
    source?: string;
}

function matches(entry: CreatureIndexEntry, filter: CreatureFilter): boolean {
    if (filter.names && !filter.names.some(name => name.toLowerCase() === entry.name.toLowerCase() || name === entry.id)) return false;
    if (filter.minLevel !== undefined && entry.level < filter.minLevel) return false;
    if (filter.maxLevel !== undefined && entry.level > filter.maxLevel) return false;
    if (filter.source && entry.source !== filter.source) return false;
    return true;
}

/** Le descrizioni distinte (per testo normalizzato) delle creature che passano il filtro, in ordine di livello e nome. `allKeys` = tutti i testi del bestiario. */
export async function collectCreatureDescriptions(filter: CreatureFilter = {}, options: { allKeys?: boolean } = {}): Promise<{ descriptions: Map<string, CreatureDescriptionStat>; allKeys: Set<string>; creatureCount: number }> {
    const index = [...(await getCreatureIndex())].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const descriptions = new Map<string, CreatureDescriptionStat>();
    const allKeys = new Set<string>();
    const animals = filter.summonAnimals ? new Set(filterSummonCandidates(index, 'summon-animal', 10).map(entry => entry.id)) : undefined;
    let creatureCount = 0;
    for (const entry of index) {
        // senza `allKeys` (lo script) si leggono solo le creature del filtro; con `allKeys` (il test dei lotti orfani) tutto il bestiario
        if (!options.allKeys && (!matches(entry, filter) || (animals && !animals.has(entry.id)))) continue;
        const creature = await loadCreature(entry.id);
        if (!creature) continue;
        creatureCount++;
        const en = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` }).description?.trim() ?? '';
        if (!en) continue;
        const key = normalizeSummonText(en);
        allKeys.add(key);
        if (!matches(entry, filter) || (animals && !animals.has(entry.id)) || descriptions.has(key)) continue;
        descriptions.set(key, { id: entry.id, name: entry.name, level: entry.level, source: entry.source, en });
    }
    return { descriptions, allKeys, creatureCount };
}
