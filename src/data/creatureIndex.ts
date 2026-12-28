/**
 * Archivio creature Foundry (fase 6, L6): indice compatto + loader a richiesta.
 *
 * Nulla qui e' nel bundle iniziale: l'indice (un solo modulo generato) e gli shard con i JSON completi sono import
 * dinamici, risolti solo alla prima chiamata. I file sono generati da scripts/generate-creature-index.mjs
 * (`npm run generate:pf2e-data`) a partire da src/data/pf2e/, che non viene mai modificato.
 *
 * Primo giro: solo creature (type "npc"); i pericoli (hazard) restano fuori.
 * Riferimento in sessione: `monsterId = 'db:' + entry.id` (l'id e' lo slug del file, unico e stabile).
 */
import type { CreatureIndexRow } from './generated/creature-index.generated.js'

/** Voce dell'indice: tutto cio' che serve a elencare, cercare e filtrare senza caricare lo statblock. */
export interface CreatureIndexEntry {
  /** Slug unico e stabile (es. 'goblin-warrior'). Gli omonimi di pack diversi hanno il suffisso del pack. */
  id: string
  name: string
  /** Livello Foundry, da -1 a 25. */
  level: number
  /** Tratti Foundry (slug minuscoli), tipo di creatura incluso. */
  traits: string[]
  rarity: string
  size: string
  /** Titolo della pubblicazione (es. 'Pathfinder Monster Core'). */
  source: string
  /** Cartella del pack Foundry. */
  pack: string
  /** Primo tratto che e' un tipo di creatura ('humanoid', 'undead', ...); '' se manca. */
  creatureType: string
  /** Modificatore di Percezione (iniziativa). */
  perception: number
  remaster: boolean
}

/** JSON Foundry di una creatura, alleggerito (niente immagini ne' note private); campi non elencati restano disponibili. */
export interface FoundryCreature {
  _id: string
  name: string
  type: 'npc'
  system: {
    attributes: { hp: { max: number; value: number }; ac: { value: number }; [key: string]: unknown }
    details: { level: { value: number }; [key: string]: unknown }
    [key: string]: unknown
  }
  items: Array<{ _id: string; name: string; type: string; system: Record<string, unknown>; [key: string]: unknown }>
  [key: string]: unknown
}

type ShardModule = { default: Record<string, FoundryCreature> }

// Un import per shard, nessuno eager: Vite genera un chunk per file, scaricato solo quando serve.
const shardLoaders = import.meta.glob<ShardModule>('./generated/creatures/shard-*.js')

interface LoadedIndex {
  entries: readonly CreatureIndexEntry[]
  shardById: Map<string, number>
}

let indexPromise: Promise<LoadedIndex> | null = null
const shardPromises = new Map<number, Promise<ShardModule['default']>>()
const creaturePromises = new Map<string, Promise<FoundryCreature | null>>()

function loadIndex(): Promise<LoadedIndex> {
  if (!indexPromise) {
    indexPromise = import('./generated/creature-index.generated.js').then(({ default: data }) => {
      const entries: CreatureIndexEntry[] = []
      const shardById = new Map<string, number>()
      for (const row of data.rows as CreatureIndexRow[]) {
        const [id, name, level, traits, rarity, size, sourceIndex, packIndex, creatureType, perception, remaster, shard] = row
        entries.push({
          id, name, level, traits, rarity, size,
          source: data.sources[sourceIndex],
          pack: data.packs[packIndex],
          creatureType, perception,
          remaster: remaster === 1,
        })
        shardById.set(id, shard)
      }
      return { entries, shardById }
    })
    // Un fallimento (es. rete assente) non resta in cache: la chiamata successiva riprova.
    indexPromise.catch(() => { indexPromise = null })
  }
  return indexPromise
}

function loadShard(shard: number): Promise<ShardModule['default']> {
  let promise = shardPromises.get(shard)
  if (!promise) {
    const loader = shardLoaders[`./generated/creatures/shard-${String(shard).padStart(3, '0')}.js`]
    if (!loader) return Promise.reject(new Error(`Creature shard ${shard} not found`))
    promise = loader().then((module) => module.default)
    shardPromises.set(shard, promise)
    promise.catch(() => { shardPromises.delete(shard) })
  }
  return promise
}

/** Tutte le creature dei pack Foundry (circa 6 100), ordinate per id. Carica l'indice alla prima chiamata. */
export async function getCreatureIndex(): Promise<readonly CreatureIndexEntry[]> {
  return (await loadIndex()).entries
}

/**
 * JSON Foundry completo della creatura con quell'id, oppure `null` se non esiste. Carica solo lo shard che la contiene.
 * Lo shard e' in cache, ma ogni chiamata restituisce una COPIA (structuredClone): modificare il risultato non cambia
 * le chiamate successive.
 */
export async function loadCreature(id: string): Promise<FoundryCreature | null> {
  let promise = creaturePromises.get(id)
  if (!promise) {
    promise = (async () => {
      const { shardById } = await loadIndex()
      const shard = shardById.get(id)
      if (shard === undefined) return null
      return (await loadShard(shard))[id] ?? null
    })()
    creaturePromises.set(id, promise)
    // Solo gli errori di caricamento si ritentano; "non trovata" (null) resta in cache.
    promise.catch(() => { creaturePromises.delete(id) })
  }
  const creature = await promise
  // Copia: l'oggetto in cache e' condiviso da tutti i chiamanti e una modifica (es. un mostro del tracker) non deve filtrare.
  return creature ? structuredClone(creature) : null
}
