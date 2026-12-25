// @vitest-environment happy-dom
/**
 * QA n243 FL4: con l'app in inglese la Bone Ship mostrava «(Divine, Evil)» in testa a Skeleton Crew. Il tratto di allineamento si toglie
 * solo nella resa; il testo salvato resta quello di Foundry, perché fa da chiave dei testi italiani.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { en as enDict } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => (enDict as Record<string, string>)[key] ?? key, language: 'en' }),
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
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
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
});

describe('QA n243 FL4: statblock in inglese senza tratti di allineamento', () => {
    it('Bone Ship: «(Divine) The bone ship…» a schermo, «(Divine, Evil)» nei dati', async () => {
        const monster = foundryCreatureToGMMonster((await loadCreature('bone-ship'))!, { id: 'db:bone-ship' });
        const crew = monster.actions.find(action => action.name === 'Skeleton Crew');
        expect(crew?.text).toMatch(/^\(Divine, Evil\) The bone ship/);
        await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
        const texts = Array.from(container.querySelectorAll('.gm-action-text')).map(p => p.textContent ?? '');
        expect(texts.some(text => text.startsWith('(Divine) The bone ship is compelled'))).toBe(true);
        expect(texts.join(' | ')).not.toMatch(/\b(?:Evil|Good|Lawful|Chaotic)\b/);
    });
});
