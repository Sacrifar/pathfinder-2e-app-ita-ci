// @vitest-environment happy-dom
/**
 * SF2-L12 lotto 2, correttivo (rilievo 5): il tiro di un'abilita' cliccabile dello statblock ha etichetta e parti del registro
 * localizzate («Atletica» in italiano, «Athletics» in inglese). Serve il DOM reale perche' l'etichetta nasce al clic.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { rollSessionMonster } from '../../services/gmSession';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let currentLanguage = 'en';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => key, language: currentLanguage }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => (currentLanguage === 'it' && entity.nameIt ? entity.nameIt : entity.name),
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string; rawDescriptionIt?: string; descriptionIt?: string }) =>
        (currentLanguage === 'it' && (entity.rawDescriptionIt || entity.descriptionIt)) ? (entity.rawDescriptionIt || entity.descriptionIt || '') : (entity.rawDescription || entity.description),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rolls: [] }) }));
vi.mock('../../services/gmSession', () => ({ rollSessionMonster: vi.fn() }));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.mocked(rollSessionMonster).mockReset();
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

async function clickAthletics(language: string) {
    currentLanguage = language;
    const creature = await loadCreature('aapoph-granitescale');
    const monster = foundryCreatureToGMMonster(creature!, { id: 'db:aapoph-granitescale' });
    await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
    const button = Array.from(container.querySelectorAll('button')).find(b => /^(Athletics|Atletica) \+\d+/.test(b.textContent ?? ''));
    expect(button, 'pulsante dell\'abilita Atletica').toBeTruthy();
    await act(async () => { button!.click(); });
    const call = vi.mocked(rollSessionMonster).mock.calls[0];
    expect(call, 'tiro registrato').toBeTruthy();
    // argomenti: dice, monster, name, formula, label, isSecret, initiative, labelParts
    return { label: call[4], parts: call[7] ?? [] };
}

describe('GMMonsterStatBlock - tiro di abilita cliccabile', () => {
    it('italiano: etichetta del tiro «Atletica» e parte del registro bilingue', async () => {
        const { label, parts } = await clickAthletics('it');
        expect(label).toContain('Atletica');
        expect(label).not.toContain('Athletics');
        expect(parts).toContainEqual({ en: 'Athletics', it: 'Atletica' });
    });

    it('inglese: etichetta «Athletics» invariata', async () => {
        const { label } = await clickAthletics('en');
        expect(label).toContain('Athletics');
        expect(label).not.toContain('Atletica');
    });
});
