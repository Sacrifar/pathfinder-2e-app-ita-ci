import type { EquippedItem } from '../types/character';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import type { FormerNameFinder } from '../data/formerItalianNames';
import { withBaseRunes } from './baseRunes';
import { generateInstanceId } from './equipmentInstance';

/** Una voce dell'equipaggiamento dei dati, ridotta a quel che serve per sceglierla e regalarla. */
export interface TreasureCatalogEntry {
    id: string;
    name: string;
    nameIt?: string;
    kind: 'weapon' | 'armor' | 'shield' | 'gear';
    level: number;
    priceGp: number;
    qty?: number;
    bulk: number;
    isContainer?: boolean;
    capacity?: number;
    bulkReduction?: number;
    /** Rune proprie di un oggetto dell'equipaggiamento (Handwraps of Mighty Blows), copiate come nell'aggiunta normale */
    gearRunes?: { potencyRune?: number; strikingRune?: string };
}

const MAX_RESULTS = 25;

const fold = (text: string): string => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Catalogo completo (armi, armature, scudi, oggetti): chiamare solo a gioco dati caricato, mai a livello di modulo. */
export function treasureCatalog(): TreasureCatalogEntry[] {
    // Gli oggetti con rune proprie (Handwraps of Mighty Blows) stanno sia tra le armi sia tra l'equipaggiamento: una sola voce per id,
    // quella dell'equipaggiamento (come fa baseRunes.ts), poi armi, armature, scudi.
    const all: TreasureCatalogEntry[] = [
        ...getGear().map(g => ({
            id: g.id, name: g.name, nameIt: g.nameIt, kind: 'gear' as const, level: g.level, priceGp: g.priceGp, bulk: g.bulk,
            qty: g.qty, isContainer: g.isContainer, capacity: g.capacity, bulkReduction: g.bulkReduction,
            ...(g.baseRunes ? { gearRunes: { ...g.baseRunes } } : {}),
        })),
        ...getWeapons().map(w => ({ id: w.id, name: w.name, nameIt: w.nameIt, kind: 'weapon' as const, level: w.level, priceGp: w.priceGp, bulk: w.bulk })),
        ...getArmor().map(a => ({ id: a.id, name: a.name, nameIt: a.nameIt, kind: 'armor' as const, level: a.level, priceGp: a.priceGp, bulk: a.bulk })),
        ...getShields().map(s => ({ id: s.id, name: s.name, nameIt: s.nameIt, kind: 'shield' as const, level: s.level, priceGp: s.priceGp, bulk: s.bulk })),
    ];
    const seen = new Set<string>();
    return all.filter(entry => (seen.has(entry.id) ? false : (seen.add(entry.id), true)));
}

/**
 * Ricerca bilingue (nome inglese o italiano, senza accenti, per parti): prima i nomi che iniziano con il testo, poi gli altri, infine quelli
 * trovati solo col nome italiano di prima (`findFormer`, interfaccia italiana).
 */
export function searchTreasureCatalog(entries: readonly TreasureCatalogEntry[], query: string, findFormer?: FormerNameFinder): TreasureCatalogEntry[] {
    const q = fold(query.trim());
    if (q.length < 2) return [];
    const words = q.split(/\s+/);
    const scored: Array<{ entry: TreasureCatalogEntry; rank: number }> = [];
    for (const entry of entries) {
        const names = [fold(entry.name), entry.nameIt ? fold(entry.nameIt) : ''];
        const today = names.some(name => words.every(word => name.includes(word)));
        if (!today && !findFormer?.('equipment', entry, query)) continue;
        scored.push({ entry, rank: !today ? 2 : names.some(name => name.startsWith(q)) ? 0 : 1 });
    }
    scored.sort((a, b) => a.rank - b.rank || a.entry.name.localeCompare(b.entry.name));
    return scored.slice(0, MAX_RESULTS).map(s => s.entry);
}

/** Oggetto nuovo per l'inventario del destinatario: l'id dei dati resta (si ritrova la scheda dell'oggetto), l'istanza e' sua. */
export function catalogEntryToEquipped(entry: TreasureCatalogEntry, quantity: number): EquippedItem {
    // Come l'aggiunta normale: le rune proprie dell'oggetto (armi/armature/scudi tramite withBaseRunes, equipaggiamento tramite `runes`)
    return withBaseRunes({
        id: entry.id,
        instanceId: generateInstanceId(),
        name: entry.name,
        bulk: entry.bulk,
        quantity: Math.max(1, Math.floor(Number.isFinite(quantity) ? quantity : 1)) * (entry.qty ?? 1),
        worn: false,
        invested: false,
        ...(entry.isContainer ? { isContainer: true, capacity: entry.capacity, bulkReduction: entry.bulkReduction } : {}),
        ...(entry.gearRunes ? { runes: { ...entry.gearRunes } as EquippedItem['runes'] } : {}),
    });
}
