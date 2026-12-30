import { describe, expect, it } from 'vitest'
import { getCreatureIndex, loadCreature } from './creatureIndex'

describe('getCreatureIndex', () => {
  it('elenca tutte le creature dei pack (type npc; i pericoli restano fuori)', async () => {
    const index = await getCreatureIndex()
    // Soglia larga: il numero esatto dipende dai pack (oggi 6 121 creature + 1 116 pericoli esclusi).
    expect(index.length).toBeGreaterThan(6000)
  })

  it('ogni voce ha nome, livello numerico (-1..25), tratti, fonte e pack', async () => {
    const index = await getCreatureIndex()
    for (const entry of index) {
      expect(typeof entry.id).toBe('string')
      expect(entry.name.length, entry.id).toBeGreaterThan(0)
      expect(Number.isInteger(entry.level), entry.id).toBe(true)
      expect(entry.level, entry.id).toBeGreaterThanOrEqual(-1)
      expect(entry.level, entry.id).toBeLessThanOrEqual(25)
      expect(Array.isArray(entry.traits), entry.id).toBe(true)
      expect(entry.source.length, entry.id).toBeGreaterThan(0)
      expect(entry.pack.length, entry.id).toBeGreaterThan(0)
      expect(Number.isFinite(entry.perception), entry.id).toBe(true)
      expect(['common', 'uncommon', 'rare', 'unique'], entry.id).toContain(entry.rarity)
    }
  })

  it('nessun id duplicato', async () => {
    const index = await getCreatureIndex()
    expect(new Set(index.map((entry) => entry.id)).size).toBe(index.length)
  })

  it('goblin-warrior: livello -1, tratti goblin/umanoide, Percezione +2, tipo humanoid', async () => {
    const entry = (await getCreatureIndex()).find((candidate) => candidate.id === 'goblin-warrior')
    expect(entry).toMatchObject({ name: 'Goblin Warrior', level: -1, perception: 2, creatureType: 'humanoid', pack: 'pathfinder-monster-core' })
    expect(entry?.traits).toEqual(expect.arrayContaining(['goblin', 'humanoid']))
  })

  it('omonimi di pack diversi restano due creature distinte (stesso nome, id diverso)', async () => {
    const almiraj = (await getCreatureIndex()).filter((entry) => entry.name === 'Almiraj')
    expect(almiraj.length).toBeGreaterThanOrEqual(2)
    expect(new Set(almiraj.map((entry) => entry.id)).size).toBe(almiraj.length)
    expect(almiraj.some((entry) => entry.id === 'almiraj')).toBe(true)
  })

  it('e\' la stessa lista a ogni chiamata (cache)', async () => {
    expect(await getCreatureIndex()).toBe(await getCreatureIndex())
  })
})

describe('loadCreature', () => {
  it('goblin-warrior: JSON Foundry completo con PF numerici', async () => {
    const creature = await loadCreature('goblin-warrior')
    expect(creature).not.toBeNull()
    expect(creature?.name).toBe('Goblin Warrior')
    expect(creature?.system.attributes.hp.max).toBe(6)
    expect(Array.isArray(creature?.items)).toBe(true)
    // alleggerito: niente immagini ne' note private
    expect(creature?.img).toBeUndefined()
    expect((creature?.system.details as Record<string, unknown>).privateNotes).toBeUndefined()
  })

  it('id inesistente: null, nessuna eccezione', async () => {
    await expect(loadCreature('questa-creatura-non-esiste')).resolves.toBeNull()
    await expect(loadCreature('')).resolves.toBeNull()
    await expect(loadCreature('db:goblin-warrior')).resolves.toBeNull()
  })

  it('due chiamate: stesso contenuto dalla cache, ma copie indipendenti', async () => {
    const first = await loadCreature('goblin-warrior')
    const second = await loadCreature('goblin-warrior')
    expect(second).toEqual(first)
    expect(second).not.toBe(first)
  })

  it('modificare il risultato non cambia la chiamata successiva', async () => {
    const first = await loadCreature('goblin-warrior')
    expect(first).not.toBeNull()
    if (!first) return
    first.name = 'Modificato'
    first.system.attributes.hp.max = 999
    first.items.length = 0
    const again = await loadCreature('goblin-warrior')
    expect(again?.name).toBe('Goblin Warrior')
    expect(again?.system.attributes.hp.max).toBe(6)
    expect(again?.items.length).toBeGreaterThan(0)
  })

  it('un campione sparso su tutti gli shard coincide con l\'indice (nome, livello, PF numerici)', async () => {
    const index = await getCreatureIndex()
    const step = Math.floor(index.length / 12)
    for (let position = 0; position < index.length; position += step) {
      const entry = index[position]
      const creature = await loadCreature(entry.id)
      expect(creature, entry.id).not.toBeNull()
      expect(creature?.name, entry.id).toBe(entry.name)
      expect(creature?.system.details.level.value, entry.id).toBe(entry.level)
      expect(typeof creature?.system.attributes.hp.max, entry.id).toBe('number')
    }
  })
})
