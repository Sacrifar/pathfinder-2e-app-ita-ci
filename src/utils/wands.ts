/**
 * Bacchette che contengono un incantesimo (lotto H8). GM Core, «Wands»: «wands let you cast a specific spell without expending a spell slot. They can be used once per day, but can be
 * overcharged to attempt to cast them again at great risk. Each wand holds a spell of a certain rank, determined when the wand is created. Cantrips, focus spells, and rituals can't be placed
 * in wands.» Lanciare dalla bacchetta: «a Cast a Spell activity using the normal number of actions for the spell»; «To cast a spell from a wand, it must be on your spell list»; si usano
 * il tuo attacco e la tua CD. Sovraccarico: «Cast the Spell again, then roll a DC 10 flat check. On a success, the wand is broken. On a failure, the wand is destroyed. If anyone tries to
 * overcharge a wand when it's already been overcharged that day, the wand is automatically destroyed ... and no spell is cast.»
 *
 * Qui: le bacchette generiche (Magic Wand, Wand of Widening) con l'incantesimo che il giocatore sceglie sull'oggetto; il lancio, gli usi e l'azzeramento al riposo riusano lo schema degli oggetti
 * con incantesimo (itemGrantedSpellList.ts: `grantedSpellCasts`). Le bacchette nominate con un incantesimo fisso restano fuori.
 */
import type { EquippedItem } from '../types/character';
import { getSpells } from '../data/pf2e-loader';

export type WandKind = 'magic' | 'widening';
export interface WandInfo { kind: WandKind; rank: number }

const WAND_NAME_RE = /^(Magic Wand|Wand of Widening) \((\d+)(?:st|nd|rd|th)-Rank Spell\)$/i;

/** La bacchetta generica (e il suo rango) dal nome dell'oggetto; `undefined` per ogni altro oggetto */
export function wandInfo(itemName: string | undefined): WandInfo | undefined {
    const m = WAND_NAME_RE.exec((itemName ?? '').trim());
    if (!m) return undefined;
    return { kind: /widening/i.test(m[1]) ? 'widening' : 'magic', rank: parseInt(m[2], 10) };
}

const AREA_RE = /^(\d+)-foot\s+(burst|cone|line|emanation)$/i;

/**
 * Wand of Widening: «Add 5 feet to the radius of a burst that normally has a radius of at least 10 feet; add 5 feet to the length of a cone or line that is normally 15 feet long or smaller;
 * or add 10 feet to the length of a larger cone or line.» I confronti sono sull'area di partenza (un cono da 15 ft prende +5, non +5 e poi +10). Una sola funzione per il lettore e per il rilevatore K16.
 */
export function wideningBonus(area: string | null | undefined): number {
    const m = AREA_RE.exec((area ?? '').trim());
    if (!m) return 0;
    const size = parseInt(m[1], 10);
    const type = m[2].toLowerCase();
    if (type === 'burst') return size >= 10 ? 5 : 0;
    if (type === 'cone' || type === 'line') return size <= 15 ? 5 : 10;
    return 0;
}

/** L'area allargata dalla bacchetta; invariata quando la regola non la tocca */
export function widenedArea(area: string | null | undefined): string | null | undefined {
    const bonus = wideningBonus(area);
    const m = AREA_RE.exec((area ?? '').trim());
    return bonus && m ? `${parseInt(m[1], 10) + bonus}-foot ${m[2].toLowerCase()}` : area;
}

/**
 * Le due regole `ItemAlteration` `area-size` di una Wand of Widening che `wideningBonus` implementa davvero (il rilevatore K16 chiede questa funzione, non il predicato):
 * +5 per l'esplosione di raggio ≥ 10 e il cono o la linea fino a 15 ft; +10 per il cono o la linea oltre 15 ft; entrambe sul rango esatto della bacchetta e con la spunta `wand-of-widening`.
 */
export function wideningRuleRead(rule: Record<string, unknown>, itemSlug: string): boolean {
    if (!/^wand-of-widening-\d+(?:st|nd|rd|th)-rank-spell$/.test(itemSlug) || rule.key !== 'ItemAlteration' || rule.itemType !== 'spell' || rule.property !== 'area-size' || rule.mode !== 'add') return false;
    const predicate = JSON.stringify(rule.predicate ?? '');
    // The exact rank of the wand (from its slug): rank 1 `item:rank:1`; the others `{ lte: ['item:rank', N] }` with the same N (the spell of the wand is never above the wand's rank)
    const n = parseInt(/^wand-of-widening-(\d+)/.exec(itemSlug)![1], 10);
    const rankOk = n === 1 ? predicate.includes('"item:rank:1"') : predicate.includes(`"lte":["item:rank",${n}]`);
    if (!rankOk || !predicate.includes('"wand-of-widening"')) return false;
    if (rule.value === 5) return predicate.includes('"item:area:type:burst"') && predicate.includes('"gte":["item:area:size",10]') && predicate.includes('"lte":["item:area:size",15]');
    if (rule.value === 10) return predicate.includes('"gt":["item:area:size",15]') && predicate.includes('"item:area:type:line"') && predicate.includes('"item:area:type:cone"');
    return false;
}

export interface WandSpellOption { id: string; name: string; rank: number }

/**
 * Gli incantesimi che la bacchetta può contenere: non trucchetti, incantesimi di focalizzazione o rituali; di rango base non oltre quello della bacchetta (si può fare una bacchetta con la versione
 * potenziata); per la Wand of Widening (Craft Requirements) tempo di lancio 1 o 2 azioni, nessuna durata, area di esplosione (10 ft o più), cono o linea.
 */
export function wandSpellOptions(info: WandInfo): WandSpellOption[] {
    return getSpells()
        .filter(s => {
            if (s.rank < 1 || s.rank > info.rank) return false;
            const traits = (s.traits ?? []).map(t => t.toLowerCase());
            // The loader marks the rituals (`isRitual`): no spell of the data has a `ritual` trait
            if (s.isRitual || traits.includes('cantrip') || traits.includes('focus') || traits.includes('ritual')) return false;
            if (info.kind !== 'widening') return true;
            if (!/^[12]$/.test(String(s.castTime))) return false;
            if (s.duration || s.sustained) return false;
            return wideningBonus(s.area) > 0;
        })
        .map(s => ({ id: s.id, name: s.name, rank: s.rank }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

/** Stato dell'incantesimo contenuto e del sovraccarico di una bacchetta del personaggio */
export interface WandState { spellId?: string; overcharged?: boolean; checkPending?: boolean; broken?: boolean; destroyed?: boolean }

export const wandStateOf = (item: Pick<EquippedItem, 'wand'>): WandState => item.wand ?? {};

/** Il costo in azioni del lancio da una Wand of Widening: «2 if the spell normally takes 1 to cast, or 3 if the spell normally takes 2» */
export function wideningActions(castTime: string | undefined): number | undefined {
    const n = /^[12]$/.test(String(castTime)) ? parseInt(String(castTime), 10) : undefined;
    return n === undefined ? undefined : n + 1;
}
