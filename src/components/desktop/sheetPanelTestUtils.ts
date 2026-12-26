import { act } from 'react';
import type { Root } from 'react-dom/client';
import { vi } from 'vitest';
import * as auth from '../../contexts/AuthContext';

// Colpi monta subito SheetInitiativePanel, anche nei test del layout senza AuthProvider.
export function signedOutSheet() {
    const spy = vi.spyOn(auth, 'useAuth').mockReturnValue({ user: null, loading: false } as ReturnType<typeof auth.useAuth>);
    return () => { spy.mockRestore(); };
}

export async function settleSheetPanels() {
    await act(async () => { await vi.dynamicImportSettled(); });
}

// L'afterEach del setup globale arriva dopo lo smontaggio locale. Il render all'uscita
// dal primo act può chiedere un altro pannello lazy: attendi anche quello prima di smontare.
export async function unmountSheet(root: Root) {
    await settleSheetPanels();
    await act(async () => {
        await vi.dynamicImportSettled();
        root.unmount();
    });
}
