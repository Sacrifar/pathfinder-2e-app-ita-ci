import { beforeAll, describe, expect, it, vi } from 'vitest'
import { getCreatureIndex, type CreatureIndexEntry } from '../data/creatureIndex'
import {
  CREATURE_BROWSER_STORAGE_KEY,
  filterCreatures,
  getFilterOptions,
  hasActiveFilters,
  loadBrowserState,
  normalizeFilters,
  parseSearchQuery,
  queryCreatures,
  resetFilters,
  saveBrowserState,
  searchCreatures,
  visibleRange,
} from './creatureSearch'

function entry(partial: Partial<CreatureIndexEntry> & { id: string; name: string }): CreatureIndexEntry {
  return {
    level: 1, traits: [], rarity: 'common', size: 'med', source: 'Monster Core', pack: 'monster-core',
    creatureType: '', perception: 5, remaster: true, ...partial,
  }
}

const sample: CreatureIndexEntry[] = [
  entry({ id: 'goblin-warrior', name: 'Goblin Warrior', level: -1, traits: ['goblin', 'humanoid'], size: 'sm', creatureType: 'humanoid' }),
  entry({ id: 'goblin-pyro', name: 'Goblin Pyro', level: 1, traits: ['goblin', 'humanoid'], size: 'sm', creatureType: 'humanoid' }),
  entry({ id: 'ancient-red-dragon', name: 'Ancient Red Dragon', level: 17, traits: ['dragon', 'fire'], size: 'grg', rarity: 'rare', creatureType: 'dragon', source: 'Bestiary' }),
  entry({ id: 'adult-red-dragon', name: 'Adult Red Dragon', level: 14, traits: ['dragon', 'fire'], size: 'huge', creatureType: 'dragon', source: 'Bestiary' }),
  entry({ id: 'young-red-dragon', name: 'Young Red Dragon', level: 10, traits: ['dragon', 'fire'], size: 'lg', creatureType: 'dragon', source: 'Bestiary' }),
  entry({ id: 'dragon-turtle', name: 'Dragon Turtle', level: 9, traits: ['dragon', 'water'], size: 'huge', creatureType: 'dragon' }),
  entry({ id: 'zombie-shambler', name: 'Zombie Shambler', level: 1, traits: ['mindless', 'undead', 'zombie'], creatureType: 'undead' }),
  entry({ id: 'eclair', name: 'Éclair Wisp', level: 1, traits: ['fey'], rarity: 'unique', creatureType: 'fey' }),
]

describe('ricerca bilingue (italiano)', () => {
  const extra = [
    entry({ id: 'wolf', name: 'Wolf', level: 1, traits: ['animal'], creatureType: 'animal' }),
    entry({ id: 'black-dragon', name: 'Black Dragon', level: 7, traits: ['dragon', 'acid'], creatureType: 'dragon' }),
  ]
  it('in italiano trova il nome tradotto e i tratti tradotti', () => {
    expect(searchCreatures(extra, 'lupo', 'it').map((e) => e.id)).toEqual(['wolf'])
    expect(searchCreatures(extra, 'acido', 'it').map((e) => e.id)).toEqual(['black-dragon'])
    expect(searchCreatures(extra, 'drago nero', 'it').map((e) => e.id)).toEqual(['black-dragon'])
  })
  it('in italiano il nome inglese continua a funzionare; in inglese il nome italiano no', () => {
    expect(searchCreatures(extra, 'wolf', 'it').map((e) => e.id)).toEqual(['wolf'])
    expect(searchCreatures(extra, 'lupo', 'en')).toEqual([])
    expect(queryCreatures(extra, 'lupo', {}, 'it').map((e) => e.id)).toEqual(['wolf'])
  })
  it('senza traduzione resta l\'inglese e nessun falso positivo', () => {
    expect(searchCreatures(sample, 'goblin warrior', 'it').map((e) => e.id)).toEqual(['goblin-warrior'])
    expect(searchCreatures(extra, 'zzzz', 'it')).toEqual([])
  })
})

describe('parseSearchQuery', () => {
  it('separa parole e esclusioni, ignora un "-" da solo e gli spazi doppi', () => {
    expect(parseSearchQuery('  Dragon  -Ancient - -adult ')).toEqual({ include: ['dragon'], exclude: ['ancient', 'adult'] })
  })
})

describe('searchCreatures (dati finti)', () => {
  it('parole in AND su nome + tratti', () => {
    expect(searchCreatures(sample, 'goblin warrior').map((e) => e.id)).toEqual(['goblin-warrior'])
    // "fire" e' solo un tratto: la parola e' cercata anche nei tratti.
    expect(searchCreatures(sample, 'dragon fire').map((e) => e.id)).toEqual(['young-red-dragon', 'adult-red-dragon', 'ancient-red-dragon'])
  })

  it('sottostringa: "gob" trova i goblin; accenti e maiuscole ignorati', () => {
    expect(searchCreatures(sample, 'GOB').length).toBe(2)
    expect(searchCreatures(sample, 'eclair').map((e) => e.id)).toEqual(['eclair'])
  })

  it('tutti i termini esclusi contano, non solo il primo', () => {
    const ids = searchCreatures(sample, 'dragon -ancient -adult').map((e) => e.id)
    expect(ids).toEqual(['dragon-turtle', 'young-red-dragon'])
    expect(ids).not.toContain('ancient-red-dragon')
    expect(ids).not.toContain('adult-red-dragon')
  })

  it('solo esclusioni: tutto tranne i termini; query vuota: tutto, ordinato', () => {
    expect(searchCreatures(sample, '-dragon').length).toBe(4)
    expect(searchCreatures(sample, '').length).toBe(sample.length)
  })

  it('nessun risultato: lista vuota, nessun ripiego "vicino"', () => {
    expect(searchCreatures(sample, 'zzzzzz')).toEqual([])
    expect(searchCreatures(sample, 'goblin dragon')).toEqual([])
  })

  it('ordine: livello crescente, poi nome', () => {
    const result = searchCreatures(sample, '')
    const levels = result.map((e) => e.level)
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    // livello 1: Éclair, Goblin Pyro, Zombie in ordine di nome (localeCompare: É dopo D, prima di G)
    expect(result.filter((e) => e.level === 1).map((e) => e.id)).toEqual(['eclair', 'goblin-pyro', 'zombie-shambler'])
  })

  it('l\'ordinamento si fa una volta sola per array: ricerche e filtri successivi non riordinano', () => {
    const list = [...sample].reverse()
    const first = searchCreatures(list, '').map((e) => e.id)
    const sortSpy = vi.spyOn(Array.prototype, 'sort')
    try {
      const again = [
        searchCreatures(list, 'dragon').map((e) => e.id),
        searchCreatures(list, 'dragon -ancient').map((e) => e.id),
        queryCreatures(list, 'dragon', { minLevel: 10 }).map((e) => e.id),
        searchCreatures(list, '').map((e) => e.id),
      ]
      expect(sortSpy).not.toHaveBeenCalled()
      expect(again[3]).toEqual(first)
      expect(again[0]).toEqual(['dragon-turtle', 'young-red-dragon', 'adult-red-dragon', 'ancient-red-dragon'])
      expect(again[2]).toEqual(['young-red-dragon', 'adult-red-dragon', 'ancient-red-dragon'])
    } finally {
      sortSpy.mockRestore()
    }
  })

  it('non modifica l\'elenco ricevuto', () => {
    const copy = [...sample]
    searchCreatures(sample, 'dragon')
    expect(sample).toEqual(copy)
  })
})

describe('filterCreatures (dati finti)', () => {
  it('intervallo di livello, incluso agli estremi', () => {
    expect(filterCreatures(sample, { minLevel: 9, maxLevel: 14 }).map((e) => e.id).sort()).toEqual(['adult-red-dragon', 'dragon-turtle', 'young-red-dragon'])
  })

  it('intervallo invertito: scambiato in modo esplicito, mai lista vuota silenziosa', () => {
    const { filters, swapped } = normalizeFilters({ minLevel: 5, maxLevel: 2 })
    expect(swapped).toBe(true)
    expect(filters).toMatchObject({ minLevel: 2, maxLevel: 5 })
    expect(normalizeFilters({ minLevel: 2, maxLevel: 5 }).swapped).toBe(false)
    expect(filterCreatures(sample, { minLevel: 10, maxLevel: -1 }).length).toBe(filterCreatures(sample, { minLevel: -1, maxLevel: 10 }).length)
    expect(filterCreatures(sample, { minLevel: 10, maxLevel: -1 }).length).toBeGreaterThan(0)
  })

  it('rarita, taglia, tipo e fonte, anche insieme', () => {
    expect(filterCreatures(sample, { rarity: 'unique' }).map((e) => e.id)).toEqual(['eclair'])
    expect(filterCreatures(sample, { size: 'sm' }).length).toBe(2)
    expect(filterCreatures(sample, { creatureType: 'undead' }).map((e) => e.id)).toEqual(['zombie-shambler'])
    expect(filterCreatures(sample, { source: 'Bestiary', size: 'huge' }).map((e) => e.id)).toEqual(['adult-red-dragon'])
  })

  it('filtri vuoti: tutto', () => {
    expect(filterCreatures(sample, {}).length).toBe(sample.length)
    expect(hasActiveFilters({})).toBe(false)
    expect(hasActiveFilters({ minLevel: 0 })).toBe(true)
  })

  it('ricerca e filtri insieme', () => {
    expect(queryCreatures(sample, 'dragon', { minLevel: 10 }).map((e) => e.id)).toEqual(['young-red-dragon', 'adult-red-dragon', 'ancient-red-dragon'])
  })
})

describe('getFilterOptions', () => {
  it('valori distinti, rarita e taglie in ordine di gioco', () => {
    const options = getFilterOptions(sample)
    expect(options.rarities).toEqual(['common', 'rare', 'unique'])
    expect(options.sizes).toEqual(['sm', 'med', 'lg', 'huge', 'grg'])
    expect(options.creatureTypes).toEqual(['dragon', 'fey', 'humanoid', 'undead'])
    expect(options.sources).toEqual(['Bestiary', 'Monster Core'])
    expect([options.minLevel, options.maxLevel]).toEqual([-1, 17])
  })
})

describe('visibleRange', () => {
  it('finestra con margine, limitata ai bordi', () => {
    expect(visibleRange(0, 400, 40, 1000, 5)).toEqual({ start: 0, end: 15 })
    expect(visibleRange(4000, 400, 40, 1000, 5)).toEqual({ start: 95, end: 115 })
    expect(visibleRange(39600, 400, 40, 1000, 5)).toEqual({ start: 985, end: 1000 })
    expect(visibleRange(0, 400, 40, 0)).toEqual({ start: 0, end: 0 })
  })
})

describe('stato persistito', () => {
  function fakeStorage(initial?: string): Storage {
    const data = new Map<string, string>(initial === undefined ? [] : [[CREATURE_BROWSER_STORAGE_KEY, initial]])
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => { data.set(k, v) },
    } as unknown as Storage
  }

  it('reset dei filtri: la ricerca resta', () => {
    const state = { query: 'goblin -pyro', filters: { minLevel: 3, rarity: 'rare' } }
    const reset = resetFilters(state)
    expect(reset.query).toBe('goblin -pyro')
    expect(reset.filters).toEqual({})
    expect(hasActiveFilters(reset.filters)).toBe(false)
  })

  it('salva e rilegge', () => {
    const storage = fakeStorage()
    const state = { query: 'dragon', filters: { minLevel: 5, maxLevel: 9, source: 'Bestiary' } }
    expect(saveBrowserState(state, storage)).toBe(true)
    expect(loadBrowserState(storage)).toEqual(state)
  })

  it('dati corrotti o storage che lancia: stato vuoto, nessuna eccezione', () => {
    expect(loadBrowserState(fakeStorage('{non json'))).toEqual({ query: '', filters: {} })
    expect(loadBrowserState(fakeStorage('{"query":5,"filters":{"minLevel":"x","rarity":3}}'))).toEqual({ query: '', filters: {} })
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('full') } } as unknown as Storage
    expect(loadBrowserState(broken)).toEqual({ query: '', filters: {} })
    expect(saveBrowserState({ query: '', filters: {} }, broken)).toBe(false)
    expect(saveBrowserState({ query: '', filters: {} }, null)).toBe(false)
  })

  it('livelli fuori scala vengono riportati a -1..25', () => {
    const storage = fakeStorage('{"query":"","filters":{"minLevel":-50,"maxLevel":99}}')
    expect(loadBrowserState(storage).filters).toEqual({ minLevel: -1, maxLevel: 25 })
  })
})

describe('archivio reale', () => {
  let index: readonly CreatureIndexEntry[]
  beforeAll(async () => { index = await getCreatureIndex() })

  it('"goblin warrior": solo voci con entrambe le parole in nome o tratti', () => {
    const result = searchCreatures(index, 'goblin warrior')
    expect(result.length).toBeGreaterThan(0)
    for (const e of result) {
      const text = `${e.name} ${e.traits.join(' ')}`.toLowerCase()
      expect(text, e.id).toContain('goblin')
      expect(text, e.id).toContain('warrior')
    }
    expect(result.some((e) => e.id === 'goblin-warrior')).toBe(true)
  })

  it('"dragon -ancient -adult": nessuna voce con "ancient" ne "adult"', () => {
    const all = searchCreatures(index, 'dragon')
    const result = searchCreatures(index, 'dragon -ancient -adult')
    expect(result.length).toBeGreaterThan(0)
    expect(result.length).toBeLessThan(all.length)
    for (const e of result) {
      const text = `${e.name} ${e.traits.join(' ')}`.toLowerCase()
      expect(text, e.id).not.toContain('ancient')
      expect(text, e.id).not.toContain('adult')
    }
  })

  it('"zzzzzz": nessun risultato', () => {
    expect(searchCreatures(index, 'zzzzzz')).toEqual([])
  })

  it('senza ricerca: tutto l\'archivio, livello crescente poi nome', () => {
    const result = searchCreatures(index, '')
    expect(result.length).toBe(index.length)
    for (let i = 1; i < result.length; i++) {
      const prev = result[i - 1]
      const cur = result[i]
      expect(prev.level <= cur.level, `${prev.id} / ${cur.id}`).toBe(true)
      if (prev.level === cur.level) expect(prev.name.localeCompare(cur.name) <= 0, `${prev.id} / ${cur.id}`).toBe(true)
    }
  })

  it('filtri sull\'archivio: livello 5-2 diventa 2-5 e non e\' vuoto', () => {
    const result = filterCreatures(index, { minLevel: 5, maxLevel: 2 })
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((e) => e.level >= 2 && e.level <= 5)).toBe(true)
  })

  it('le opzioni dei filtri coprono l\'archivio', () => {
    const options = getFilterOptions(index)
    expect(options.rarities).toContain('common')
    expect(options.creatureTypes).toContain('undead')
    expect(options.sources.length).toBeGreaterThan(3)
    expect(options.minLevel).toBeGreaterThanOrEqual(-1)
    expect(options.maxLevel).toBeLessThanOrEqual(25)
  })
})
