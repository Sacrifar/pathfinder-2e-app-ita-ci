// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { getClassIdByName } from '../../../../src/data/classMetadata'
import { createEmptyCharacter, type Character } from '../../../../src/types/character'
import { LanguageProvider } from '../../../../src/hooks/useLanguage'
import { DiceRollerProvider } from '../../../../src/hooks/useDiceRoller'
import { SpellsPanel } from '../../../../src/components/desktop/SpellsPanel'
import { it as italiano } from '../../../../src/i18n/it'

it('B147 — il Bardo vede il grado della Dedizione del Mago in italiano', async () => {
  const base = createEmptyCharacter()
  const pg: Character = {
    ...base, level: 4, classId: getClassIdByName('Bard')!,
    spellcasting: {
      ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha',
      proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } },
      archetypeEntry: {
        archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane',
        spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained',
        spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], cantrips: 0,
      },
    },
  }
  const host = document.createElement('div')
  const root = createRoot(host)
  const lingua = localStorage.getItem('pf2e-language')
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  try {
    localStorage.setItem('pf2e-language', 'it')
    await act(async () => {
      root.render(<LanguageProvider><DiceRollerProvider>
        <SpellsPanel character={pg} onCharacterUpdate={() => {}} />
      </DiceRollerProvider></LanguageProvider>)
    })
    const grado = host.querySelector('.archetype-spellcasting-section .stat-breakdown span:last-child')
    expect(grado?.textContent).toBe(italiano['proficiency.trained'])
  } finally {
    act(() => root.unmount())
    vi.unstubAllGlobals()
    if (lingua === null) localStorage.removeItem('pf2e-language')
    else localStorage.setItem('pf2e-language', lingua)
  }
})
