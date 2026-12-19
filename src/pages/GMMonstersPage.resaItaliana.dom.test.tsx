// @vitest-environment happy-dom
/**
 * Creature L0a: la pagina del GM mostra in italiano le copie dell'archivio (scheda, menu «mostro», elenco del bestiario) e passa allo
 * statblock il mostro salvato come origine di copie, iniziativa e registro. Il bestiario salvato resta in inglese.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { loadCreature } from '../data/creatureIndex';
import type { GMMonster } from '../data/gmMonsters';
import { foundryCreatureToGMMonster } from '../utils/foundryCreatureToGMMonster';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import type { GMMonsterStatBlockProps } from '../components/desktop/GMMonsterStatBlock';

const seen = vi.hoisted(() => ({ props: [] as unknown[] }));

vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => itDict[k] ?? en[k] ?? k }),
}));
vi.mock('../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({}) }));
vi.mock('../hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));
vi.mock('../services/gmMonstersCloud', () => ({ notifyGMMonstersChanged: vi.fn(), syncGMMonstersThrottled: vi.fn() }));
vi.mock('../services/gmSession', () => ({
    activeSession: () => null,
    watchSession: () => () => undefined,
    watchMembers: () => () => undefined,
    rollSessionMonster: vi.fn(),
    updateSessionMonsterConditions: vi.fn(),
    updateSessionMonsterStats: vi.fn(),
    updateSessionPlayerConditions: vi.fn(),
}));
vi.mock('../components/desktop/GMMonsterEditor', () => ({ GMMonsterEditor: () => null }));
vi.mock('../components/desktop/GMMonsterStatBlock', () => ({ GMMonsterStatBlock: (props: unknown) => { seen.props.push(props); return null; } }));
vi.mock('../components/desktop/GMSessionManager', () => ({ GMSessionManager: () => null }));
vi.mock('../components/desktop/GMQuickLookup', () => ({ GMQuickLookup: () => null }));
vi.mock('../components/desktop/GMCheatSheet', () => ({ GMCheatSheet: () => null }));
vi.mock('../components/desktop/GMMobileBar', () => ({ GMMobileBar: () => null }));

import { GMMonstersPage } from './GMMonstersPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let eel: GMMonster;
let container: HTMLDivElement;
let root: Root;

describe('GMMonstersPage: copie dell\'archivio in italiano', () => {
    beforeAll(async () => {
        eel = { ...foundryCreatureToGMMonster((await loadCreature('electric-eel'))!, { id: 'db:electric-eel' }), id: 'copia-1' };
    });
    beforeEach(() => {
        localStorage.clear();
        seen.props.length = 0;
        saveGMMonsters([eel]);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        localStorage.clear();
    });

    const open = async (tab: 'combat' | 'editor') => {
        await act(async () => {
            root.render(<MemoryRouter initialEntries={[`/gm/monsters?tab=${tab}`]}><GMMonstersPage /></MemoryRouter>);
        });
        return seen.props.at(-1) as GMMonsterStatBlockProps;
    };

    it.each(['combat', 'editor'] as const)('scheda %s: resa italiana, origine = mostro salvato', async tab => {
        const stored = localStorage.getItem(GM_MONSTERS_KEY);
        const props = await open(tab);
        expect(props.monster.nameIt).toBe('Anguilla Elettrica');
        expect(props.monster.attacks.find(a => a.name === 'Jaws')?.nameIt).toBe('Fauci');
        expect(props.adjustSource).toEqual(loadGMMonsters().monsters[0]);
        expect(props.logMonster).toBe(props.adjustSource);
        expect(props.adjustSource?.nameIt).toBe('');
        expect(container.textContent).toContain('Anguilla Elettrica');
        expect(container.textContent).not.toContain('Electric Eel');
        expect(localStorage.getItem(GM_MONSTERS_KEY)).toBe(stored);
    });
});
