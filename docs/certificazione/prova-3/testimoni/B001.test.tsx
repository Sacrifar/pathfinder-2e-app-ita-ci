import { expect, it } from 'vitest'
import { getClassIdByName } from '../../../../src/data/classMetadata'
import { createEmptyCharacter } from '../../../../src/types/character'
import { recalculateCharacter } from '../../../../src/utils/characterRecalculator'
import { prepareStoredCharacter } from '../../../../src/utils/prepareStoredCharacter'

it('B001 — dopo spesa, discesa, ricarica e risalita la riserva è ancora 0/1', () => {
  const full = prepareStoredCharacter(JSON.parse(JSON.stringify({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), level: 4,
    feats: [
      { featId: 'bright-lion-dedication', source: 'class', level: 2 },
      { featId: 'blessing-of-the-sun-gods', source: 'class', level: 4, choiceMap: { sunGodsDomain: 'fire' } },
    ],
  })))
  expect(full.spellcasting?.focusPool).toEqual({ current: 1, max: 1 })
  const spent = recalculateCharacter({
    ...full, spellcasting: { ...full.spellcasting!, focusPool: { current: 0, max: 1 } },
  })
  const down = recalculateCharacter({ ...spent, level: 3 })
  const reloaded = prepareStoredCharacter(JSON.parse(JSON.stringify(down)))
  const up = recalculateCharacter({ ...reloaded, level: 4 })
  expect(up.spellcasting?.focusPool).toEqual({ current: 0, max: 1 })
})

it('B001 — massimo 2 → 1 → 2 con ricarica a massimo 1, entrambi i punti restano spesi', () => {
  const full = prepareStoredCharacter(JSON.parse(JSON.stringify({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter'), level: 8,
    feats: [
      { featId: 'campfire-chronicler-dedication', source: 'class', level: 2 },
      { featId: "listener's-boon", source: 'class', level: 4, choiceMap: { listenersBoonDomain: 'travel' } },
      { featId: "listener's-boon", source: 'class', level: 6, choiceMap: { listenersBoonDomain: 'fire' } },
    ],
  })))
  expect(full.spellcasting?.focusPool).toEqual({ current: 2, max: 2 })
  const spent = recalculateCharacter({
    ...full, spellcasting: { ...full.spellcasting!, focusPool: { current: 0, max: 2 } },
  })
  const down = recalculateCharacter({ ...spent, level: 5 })
  expect(down.spellcasting?.focusPool).toMatchObject({ current: 0, max: 1, dormantCurrent: 0, dormantMax: 2 })
  const reloaded = prepareStoredCharacter(JSON.parse(JSON.stringify(down)))
  const up = recalculateCharacter({ ...reloaded, level: 8 })
  expect(up.spellcasting?.focusPool).toEqual({ current: 0, max: 2 })
})
