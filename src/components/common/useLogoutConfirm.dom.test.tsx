// @vitest-environment happy-dom
/**
 * Dialog di logout con salvataggio locale fallito (SF-L2 correttivo): «Esporta» scarica e lascia il dialog aperto senza
 * mai chiamare il logout; si esce solo con «Esci senza salvare». Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { UnsavedLocalChangesError } from '../../services/logoutCloudSaveError';
import { useLogoutConfirm } from './useLogoutConfirm';

let dictionary = en;
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => dictionary[k] ?? k }) }));
const logoutMock = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ logout: logoutMock.fn }) }));
const exportMock = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock('./StorageErrorNotice', () => ({ exportAllCharactersStaggered: exportMock.fn }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let request: () => void;
let consoleError: ReturnType<typeof vi.spyOn> | undefined;

function Host() {
    const { requestLogout, dialog } = useLogoutConfirm();
    request = requestLogout;
    return <>{dialog}</>;
}

const buttons = () => Array.from(document.body.querySelectorAll('button'));
const byText = (text: string) => buttons().find((b) => b.textContent === text);
async function click(text: string): Promise<void> {
    const button = byText(text);
    expect(button, text).toBeTruthy();
    await act(async () => { button!.click(); });
}

describe('useLogoutConfirm con salvataggio locale fallito', () => {
    beforeEach(async () => {
        logoutMock.fn.mockReset();
        exportMock.fn.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        await act(async () => { root.render(<Host />); });
        await act(async () => { request(); });
    });

    afterEach(async () => {
        dictionary = en;
        // La spia su console.error sta in un solo test: va ripristinata (con isolate:false resterebbe attiva per i file dopo)
        consoleError?.mockRestore();
        consoleError = undefined;
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
    });

    it('rifiuto per modifiche non salvate: avviso e tre pulsanti (Esporta, Esci senza salvare, Annulla)', async () => {
        logoutMock.fn.mockRejectedValueOnce(new UnsavedLocalChangesError());
        await click(en['auth.logout']);
        expect(document.body.textContent).toContain(en['auth.logoutUnsavedChanges']);
        expect(byText(en['auth.logoutExport'])).toBeTruthy();
        expect(byText(en['auth.logoutWithoutSaving'])).toBeTruthy();
        expect(byText(en['auth.cancel'])).toBeTruthy();
        expect(byText(en['auth.logout'])).toBeUndefined();
    });

    it('«Esporta» scarica, NON chiama il logout e lascia il dialog aperto', async () => {
        logoutMock.fn.mockRejectedValueOnce(new UnsavedLocalChangesError());
        await click(en['auth.logout']);
        logoutMock.fn.mockClear();
        await click(en['auth.logoutExport']);
        expect(exportMock.fn).toHaveBeenCalledTimes(1);
        expect(logoutMock.fn).not.toHaveBeenCalled();
        expect(document.body.textContent).toContain(en['auth.logoutUnsavedChanges']);
        expect(byText(en['auth.logoutWithoutSaving'])).toBeTruthy();
        // riesportare e' una scelta esplicita dell'utente; non c'e' nessuna uscita automatica
        await click(en['auth.logoutExport']);
        expect(exportMock.fn).toHaveBeenCalledTimes(2);
        expect(logoutMock.fn).not.toHaveBeenCalled();
    });

    it('«Esci senza salvare» chiama il logout con discardUnsaved e chiude il dialog; non scarica nulla', async () => {
        logoutMock.fn.mockRejectedValueOnce(new UnsavedLocalChangesError());
        await click(en['auth.logout']);
        logoutMock.fn.mockResolvedValueOnce(undefined);
        await click(en['auth.logoutWithoutSaving']);
        expect(logoutMock.fn).toHaveBeenLastCalledWith({ discardUnsaved: true });
        expect(exportMock.fn).not.toHaveBeenCalled();
        expect(document.body.textContent).not.toContain(en['auth.logoutUnsavedChanges']);
    });

    it('cloud che fallisce dopo «Esci senza salvare»: un solo avviso (quello del cloud), nessun download', async () => {
        logoutMock.fn.mockRejectedValueOnce(new UnsavedLocalChangesError());
        await click(en['auth.logout']);
        const { LogoutCloudSaveError } = await import('../../services/logoutCloudSaveError');
        logoutMock.fn.mockRejectedValueOnce(new LogoutCloudSaveError(new Error('network')));
        consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        await click(en['auth.logoutWithoutSaving']);
        expect(document.body.querySelectorAll('[role="alert"]')).toHaveLength(1);
        expect(document.body.textContent).toContain(en['auth.logoutCloudSaveFailed']);
        expect(exportMock.fn).not.toHaveBeenCalled();
    });

    it('in volo indica il nome, esporta e permette solo di riprovare o annullare', async () => {
        const { LogoutCloudSaveError } = await import('../../services/logoutCloudSaveError');
        dictionary = italian;
        logoutMock.fn.mockRejectedValueOnce(new LogoutCloudSaveError(new Error(), [], [], ['PG $&']));
        await click(en['auth.logout']);
        expect(document.querySelector('[role="alert"]')?.textContent).toContain('PG $&');
        expect(byText('Esci senza salvare')).toBeUndefined();
        await click('Esporta i personaggi');
        expect(exportMock.fn).toHaveBeenCalledOnce();
        expect(logoutMock.fn).toHaveBeenCalledOnce();
        await click('Riprova');
        expect(logoutMock.fn).toHaveBeenLastCalledWith(undefined);
    });

    it('«Annulla» chiude senza uscire', async () => {
        logoutMock.fn.mockRejectedValueOnce(new UnsavedLocalChangesError());
        await click(en['auth.logout']);
        logoutMock.fn.mockClear();
        await click(en['auth.cancel']);
        expect(logoutMock.fn).not.toHaveBeenCalled();
        expect(document.body.textContent).not.toContain(en['auth.logoutUnsavedChanges']);
    });
});
