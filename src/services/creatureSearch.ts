import { previousCatalogName } from '../data/formerCatalogNames'
import { foldName } from '../utils/searchText'
/**
 * Archivio creature (fase 6, L7): ricerca, filtri, ordine e persistenza. Tutto puro tranne load/save dello stato,
 * che usano uno Storage iniettabile (localStorage di default, sempre in try/catch).
 *
 * Ricerca: sottostringhe senza accenti/maiuscole su nome + tratti; le parole sono in AND, `-parola` esclude
 * (TUTTE le parole escluse contano, non solo la prima). Nessun ripiego "vicino": se nulla corrisponde, la lista e' vuota.
 */
import type { CreatureIndexEntry } from '../data/creatureIndex'
import { creatureNameIt } from '../utils/summonLocalization'
import { traitNameIt } from '../utils/traitLabel'

// ---------------------------------------------------------------- ricerca

export interface ParsedQuery {
  include: string[]
  exclude: string[]
}

/** Minuscolo, senza accenti; i trattini dei tratti ("half-elf") restano com'e'. */
export function normalizeSearchText(text: string): string {
  return foldName(text)
}

/** Separa le parole; `-parola` va in `exclude`, un `-` da solo viene ignorato. */
export function parseSearchQuery(query: string): ParsedQuery {
  const include: string[] = []
  const exclude: string[] = []
  for (const token of normalizeSearchText(query).split(/\s+/)) {
    if (!token) continue
    if (token.startsWith('-')) {
      const word = token.slice(1)
      if (word) exclude.push(word)
    } else {
      include.push(token)
    }
  }
  return { include, exclude }
}

const haystackCache = new WeakMap<CreatureIndexEntry, string>()

function haystack(entry: CreatureIndexEntry): string {
  let text = haystackCache.get(entry)
  if (text === undefined) {
    text = normalizeSearchText(`${entry.name} ${entry.traits.join(' ')}`)
    haystackCache.set(entry, text)
  }
  return text
}

const haystackItCache = new WeakMap<CreatureIndexEntry, string>()

/**
 * Testo di ricerca in italiano: quello inglese piu' il nome italiano gia' tradotto (evocazioni, glossario) e i tratti
 * tradotti. Costruito una volta per voce (WeakMap). Dove non c'e' traduzione resta solo l'inglese.
 */
function haystackIt(entry: CreatureIndexEntry): string {
  let text = haystackItCache.get(entry)
  if (text === undefined) {
    const nameIt = creatureNameIt(entry.name)
    const traitsIt = entry.traits.map((slug) => traitNameIt(slug.replace(/-(?:d\d+|[pbs]|\d+)$/i, ''))).filter(Boolean)
    text = `${haystack(entry)} ${normalizeSearchText([nameIt !== entry.name ? nameIt : '', ...traitsIt].join(' '))}`
    haystackItCache.set(entry, text)
  }
  return text
}

/** Livello crescente, poi nome (confronto locale: accenti e maiuscole non cambiano l'ordine); id come ultimo spareggio. */
export function compareCreatures(a: CreatureIndexEntry, b: CreatureIndexEntry): number {
  return a.level - b.level || collator.compare(a.name, b.name) || collator.compare(a.id, b.id)
}

// Un solo Collator condiviso: molto piu' veloce di localeCompare ripetuto sulle migliaia di voci.
const collator = new Intl.Collator()

export function sortCreatures(entries: readonly CreatureIndexEntry[]): CreatureIndexEntry[] {
  return [...entries].sort(compareCreatures)
}

const sortedCache = new WeakMap<readonly CreatureIndexEntry[], CreatureIndexEntry[]>()

/**
 * L'elenco ordinato (livello, nome), calcolato UNA volta per array e poi riusato: `filter` conserva l'ordine, quindi
 * ricerca e filtri a ogni tasto non riordinano nulla. Vale per l'identita' dell'array (l'indice caricato e' sempre lo stesso).
 */
export function sortedCreatures(entries: readonly CreatureIndexEntry[]): readonly CreatureIndexEntry[] {
  let sorted = sortedCache.get(entries)
  if (!sorted) {
    sorted = sortCreatures(entries)
    sortedCache.set(entries, sorted)
  }
  return sorted
}

/** Parole incluse in AND, escluse tutte; l'ordine dell'ingresso e' conservato (non ordina). */
function matchQuery(entries: readonly CreatureIndexEntry[], query: string, language = 'en'): CreatureIndexEntry[] {
  const { include, exclude } = parseSearchQuery(query)
  const textOf = language === 'it' ? haystackIt : haystack
  return entries.filter((entry) => {
    const text = textOf(entry)
    // Old names widen positive searches only. A negative trait/name filter still refers to today's row.
    const former = language === 'it' ? previousCatalogName('creatures', entry.name) : undefined
    return include.every(word => text.includes(word) || (former && foldName(former).includes(word))) && !exclude.some(word => text.includes(word))
  })
}

/** Voci che contengono tutte le parole incluse e nessuna esclusa; ordinate per livello poi nome. */
export function searchCreatures(entries: readonly CreatureIndexEntry[], query: string, language = 'en'): CreatureIndexEntry[] {
  return matchQuery(sortedCreatures(entries), query, language)
}

// ---------------------------------------------------------------- filtri

/** Un valore vuoto o assente = filtro spento. */
export interface CreatureFilters {
  minLevel?: number | null
  maxLevel?: number | null
  rarity?: string
  size?: string
  /** Tratto che indica il tipo di creatura ('undead', 'humanoid', ...). */
  creatureType?: string
  /** Titolo della pubblicazione. */
  source?: string
}

export const EMPTY_FILTERS: Readonly<CreatureFilters> = Object.freeze({})

export function hasActiveFilters(filters: CreatureFilters): boolean {
  return (
    isLevel(filters.minLevel) || isLevel(filters.maxLevel) ||
    !!filters.rarity || !!filters.size || !!filters.creatureType || !!filters.source
  )
}

function isLevel(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Un intervallo invertito (min > max) viene SCAMBIATO in modo esplicito: `swapped` lo dice, cosi' la UI puo' mostrarlo.
 * Mai una lista vuota silenziosa.
 */
export function normalizeFilters(filters: CreatureFilters): { filters: CreatureFilters; swapped: boolean } {
  const { minLevel, maxLevel } = filters
  if (isLevel(minLevel) && isLevel(maxLevel) && minLevel > maxLevel) {
    return { filters: { ...filters, minLevel: maxLevel, maxLevel: minLevel }, swapped: true }
  }
  return { filters, swapped: false }
}

export function filterCreatures(entries: readonly CreatureIndexEntry[], filters: CreatureFilters): CreatureIndexEntry[] {
  const { filters: f } = normalizeFilters(filters)
  const min = isLevel(f.minLevel) ? f.minLevel : -Infinity
  const max = isLevel(f.maxLevel) ? f.maxLevel : Infinity
  return entries.filter((entry) =>
    entry.level >= min && entry.level <= max &&
    (!f.rarity || entry.rarity === f.rarity) &&
    (!f.size || entry.size === f.size) &&
    (!f.creatureType || entry.traits.includes(f.creatureType)) &&
    (!f.source || entry.source === f.source),
  )
}

/** Ricerca e filtri insieme; ordinati per livello poi nome. */
export function queryCreatures(
  entries: readonly CreatureIndexEntry[],
  query: string,
  filters: CreatureFilters,
  language = 'en',
): CreatureIndexEntry[] {
  return matchQuery(filterCreatures(sortedCreatures(entries), filters), query, language)
}

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'unique']
const SIZE_ORDER = ['tiny', 'sm', 'med', 'lg', 'huge', 'grg']

function orderedBy(values: Iterable<string>, order: string[]): string[] {
  return [...new Set(values)].sort((a, b) => {
    const ia = order.indexOf(a)
    const ib = order.indexOf(b)
    if (ia !== -1 || ib !== -1) return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib) || a.localeCompare(b)
    return a.localeCompare(b)
  })
}

export interface CreatureFilterOptions {
  rarities: string[]
  sizes: string[]
  creatureTypes: string[]
  sources: string[]
  minLevel: number
  maxLevel: number
}

/** Valori distinti presenti nell'indice, per riempire i menu dei filtri. */
export function getFilterOptions(entries: readonly CreatureIndexEntry[]): CreatureFilterOptions {
  let minLevel = Infinity
  let maxLevel = -Infinity
  const rarities = new Set<string>()
  const sizes = new Set<string>()
  const types = new Set<string>()
  const sources = new Set<string>()
  for (const entry of entries) {
    if (entry.level < minLevel) minLevel = entry.level
    if (entry.level > maxLevel) maxLevel = entry.level
    rarities.add(entry.rarity)
    sizes.add(entry.size)
    if (entry.creatureType) types.add(entry.creatureType)
    sources.add(entry.source)
  }
  return {
    rarities: orderedBy(rarities, RARITY_ORDER),
    sizes: orderedBy(sizes, SIZE_ORDER),
    creatureTypes: [...types].sort((a, b) => a.localeCompare(b)),
    sources: [...sources].sort((a, b) => a.localeCompare(b)),
    minLevel: entries.length ? minLevel : 0,
    maxLevel: entries.length ? maxLevel : 0,
  }
}

// ---------------------------------------------------------------- finestra della lista virtualizzata

/** Righe da disegnare per una lista a righe di altezza fissa: [start, end) con `overscan` righe in piu' per lato. */
export function visibleRange(
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  total: number,
  overscan = 6,
): { start: number; end: number } {
  if (total <= 0 || rowHeight <= 0) return { start: 0, end: 0 }
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight)
  const last = Math.ceil((Math.max(0, scrollTop) + Math.max(0, viewportHeight)) / rowHeight)
  const start = Math.min(Math.max(0, first - overscan), total)
  const end = Math.min(total, Math.max(start, last + overscan))
  return { start, end }
}

// ---------------------------------------------------------------- stato persistito

export interface CreatureBrowserState {
  query: string
  filters: CreatureFilters
}

export const CREATURE_BROWSER_STORAGE_KEY = 'pf2e-gm-creature-browser'

export const DEFAULT_BROWSER_STATE: Readonly<CreatureBrowserState> = Object.freeze({ query: '', filters: EMPTY_FILTERS })

/** Azzera i filtri e lascia la ricerca com'e'. */
export function resetFilters(state: CreatureBrowserState): CreatureBrowserState {
  return { ...state, filters: { ...EMPTY_FILTERS } }
}

function cleanString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

function cleanLevel(value: unknown): number | null | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(-1, Math.min(25, Math.round(value))) : undefined
}

/** Valida un valore letto dal disco (dati corrotti o di versioni diverse non devono rompere la pagina). */
export function sanitizeBrowserState(raw: unknown): CreatureBrowserState {
  if (!raw || typeof raw !== 'object') return { query: '', filters: {} }
  const value = raw as { query?: unknown; filters?: unknown }
  const f = (value.filters && typeof value.filters === 'object' ? value.filters : {}) as Record<string, unknown>
  const filters: CreatureFilters = {}
  const minLevel = cleanLevel(f.minLevel)
  const maxLevel = cleanLevel(f.maxLevel)
  if (minLevel !== undefined) filters.minLevel = minLevel
  if (maxLevel !== undefined) filters.maxLevel = maxLevel
  const rarity = cleanString(f.rarity)
  const size = cleanString(f.size)
  const creatureType = cleanString(f.creatureType)
  const source = cleanString(f.source)
  if (rarity) filters.rarity = rarity
  if (size) filters.size = size
  if (creatureType) filters.creatureType = creatureType
  if (source) filters.source = source
  return { query: typeof value.query === 'string' ? value.query : '', filters }
}

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadBrowserState(storage: Storage | null = defaultStorage()): CreatureBrowserState {
  try {
    const text = storage?.getItem(CREATURE_BROWSER_STORAGE_KEY)
    return sanitizeBrowserState(text ? JSON.parse(text) : null)
  } catch {
    return { query: '', filters: {} }
  }
}

/** `false` se il salvataggio non e' riuscito (storage pieno o bloccato): la pagina funziona lo stesso. */
export function saveBrowserState(state: CreatureBrowserState, storage: Storage | null = defaultStorage()): boolean {
  try {
    if (!storage) return false
    storage.setItem(CREATURE_BROWSER_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
