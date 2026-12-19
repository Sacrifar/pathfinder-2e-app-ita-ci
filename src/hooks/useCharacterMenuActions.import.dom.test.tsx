// @vitest-environment happy-dom
/**
 * SF2-UX L10 (seguiti): «Importa» del menu della scheda (handleImportJSON) con alert e navigate stubbati.
 * Memoria piena → l'alert mostra share.import.error.save (non la conferma) e la scheda si apre lo stesso;
 * salvataggio riuscito → conferma. Pragma valido solo per questo file (serve localStorage).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../i18n/en';
import { createEmptyCharacter, type Character } from '../types/character';
import { _resetCharacterStorageForTests } from '../utils/characterStorage';
import { _resetActionNoticeForTests, getActionNotice } from '../utils/actionNotice';
import { useCharacterMenuActions } from './useCharacterMenuActions';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('./useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let actions: ReturnType<typeof useCharacterMenuActions>;

function Probe({ character }: { character: Character }) {
    actions = useCharacterMenuActions(character);
    return null;
}

const fileOf = (data: unknown) => new Blob([JSON.stringify(data)]) as File;

describe('useCharacterMenuActions: handleImportJSON (SF2-UX L10)', () => {
    const alertSpy = vi.fn();

    beforeEach(async () => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        navigate.mockReset();
        alertSpy.mockReset();
        vi.stubGlobal('alert', alertSpy);
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) {
                void file.text().then(result => this.onload?.({ target: { result } }));
            }
        });
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => { root.render(<Probe character={{ ...createEmptyCharacter(), id: 'corrente' } as Character} />); });
    });

    afterEach(async () => {
        vi.unstubAllGlobals();
        await act(async () => { root.unmount(); });
        container.remove();
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('salvataggio riuscito: avviso (ActionNotice, SF2-UX L9) al posto dell\'alert, e navigazione alla nuova scheda', async () => {
        _resetActionNoticeForTests();
        await act(async () => { await actions.handleImportJSON(fileOf({ ...createEmptyCharacter(), id: 'dal-file', name: 'Ok' })); });
        expect(alertSpy).not.toHaveBeenCalled();
        expect(getActionNotice()?.message).toBe(en['menu.importedAsNew']);
        _resetActionNoticeForTests();
        expect(navigate).toHaveBeenCalledTimes(1);
        const target = navigate.mock.calls[0][0] as string;
        expect(target).toMatch(/^\/sheet\//);
        expect(target).not.toBe('/sheet/dal-file');
    });

    it('memoria piena: alert share.import.error.save (non la conferma), la scheda si apre lo stesso', async () => {
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: () => { throw new DOMException('full', 'QuotaExceededError'); },
            removeItem: () => {},
        });
        await act(async () => { await actions.handleImportJSON(fileOf({ ...createEmptyCharacter(), name: 'Troppo Grande' })); });
        expect(alertSpy).toHaveBeenCalledTimes(1);
        expect(alertSpy.mock.calls[0][0]).toBe(en['share.import.error.save']);
        expect(alertSpy.mock.calls[0][0]).not.toContain(en['menu.importedAsNew']);
        expect(navigate).toHaveBeenCalledTimes(1);
    });

    it('file non valido: alert menu.importError e nessuna navigazione', async () => {
        await act(async () => { await actions.handleImportJSON(fileOf({ build: { name: 'Altro' } })); });
        expect(alertSpy).toHaveBeenCalledWith(en['menu.importError']);
        expect(navigate).not.toHaveBeenCalled();
    });
});
