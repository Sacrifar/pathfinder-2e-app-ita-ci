// @vitest-environment happy-dom
/**
 * B24: con localStorage pieno «Crea mostro» non deve far partire il warning React «Cannot update a component (…) while rendering
 * a different component (GMMonstersPage)»: la scrittura (e l'avviso di errore di salvataggio) non gira dentro l'updater di setState.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useSyncExternalStore } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { getCustomSaveError, subscribeCustomSaveError } from '../utils/safeStorage';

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
vi.mock('../components/desktop/GMMonsterStatBlock', () => ({ GMMonsterStatBlock: () => null }));
vi.mock('../components/desktop/GMSessionManager', () => ({ GMSessionManager: () => null }));
vi.mock('../components/desktop/GMQuickLookup', () => ({ GMQuickLookup: () => null }));
vi.mock('../components/desktop/GMCheatSheet', () => ({ GMCheatSheet: () => null }));
vi.mock('../components/desktop/GMMobileBar', () => ({ GMMobileBar: () => null }));

import { GMMonstersPage } from './GMMonstersPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Come StorageErrorNotice: un altro componente iscritto allo store degli errori di salvataggio. */
const Notice = () => {
    const error = useSyncExternalStore(subscribeCustomSaveError, getCustomSaveError, () => null);
    return error ? <p role="alert" data-testid="notice">{error.keys.join(',')}</p> : null;
};

let container: HTMLDivElement;
let root: Root;

describe('GMMonstersPage: errore di salvataggio', () => {
    beforeEach(() => {
        localStorage.clear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        vi.restoreAllMocks();
        localStorage.clear();
    });

    it('«Crea mostro» con storage pieno: avviso comune sì, warning React no, mostro creato in pagina', async () => {
        const errors: string[] = [];
        vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => { errors.push(args.map(String).join(' ')); });
        await act(async () => {
            root.render(<MemoryRouter initialEntries={['/gm/monsters?tab=editor']}><Notice /><GMMonstersPage /></MemoryRouter>);
        });
        // Sull'istanza, non su Storage.prototype: happy-dom (ClassMethodBinder) lega ogni metodo di localStorage come proprietà propria al
        // primo accesso, e il localStorage è unico nel worker (isolate:false). Se un file precedente ha già chiamato localStorage.setItem,
        // uno spy sul prototipo non viene più raggiunto: la scrittura riesce e l'avviso non compare (rosso in shuffle, verde da solo).
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        const create = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes(itDict['gm.new']))!;
        await act(async () => { create.click(); });
        expect(container.querySelector('[data-testid="notice"]')).not.toBeNull();
        expect(errors.filter(e => /Cannot update a component/.test(e))).toEqual([]);
    });

    it('«Elimina mostro» chiede conferma: Annulla lascia il mostro, OK lo cancella (QA ondata 3 giro 2)', async () => {
        await act(async () => {
            root.render(<MemoryRouter initialEntries={['/gm/monsters?tab=editor']}><GMMonstersPage /></MemoryRouter>);
        });
        const button = (label: string) => Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes(label))!;
        await act(async () => { button(itDict['gm.new']).click(); });
        const stored = () => JSON.parse(localStorage.getItem('pf2e-gm-monsters') ?? '[]') as unknown[];
        const before = stored().length;
        expect(before).toBeGreaterThan(0);
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await act(async () => { button(itDict['gm.delete']).click(); });
        expect(confirm).toHaveBeenCalledTimes(1);
        expect(String(confirm.mock.calls[0][0])).toMatch(/^Eliminare «.*»\? Non si può annullare\.$/);
        expect(stored().length).toBe(before);
        confirm.mockReturnValue(true);
        await act(async () => { button(itDict['gm.delete']).click(); });
        expect(stored().length).toBe(before - 1);
    });
});
