// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pendingRollsSlot, PENDING_ROLLS_KEY, sessionStorageSlot, tabStorageSlot } from './sessionMemberStorage';

/**
 * Lotto R3a: i tiri in attesa dei dadi 3D stanno in sessionStorage (per scheda, sopravvive alla ricarica), non in localStorage (condiviso fra le schede):
 * due schede dello stesso giocatore non si pubblicano a vicenda i tiri e non si cancellano la lista.
 */
afterEach(() => { sessionStorage.clear(); localStorage.clear(); });

describe('slot per scheda (tabStorageSlot)', () => {
    it('scrive e legge in sessionStorage, mai in localStorage', () => {
        const slot = tabStorageSlot('pf2e-test-per-scheda');
        expect(slot.write('x')).toBe(true);
        expect(sessionStorage.getItem('pf2e-test-per-scheda')).toBe('x');
        expect(localStorage.getItem('pf2e-test-per-scheda')).toBeNull();
        expect(slot.read()).toBe('x');
        slot.remove();
        expect(sessionStorage.getItem('pf2e-test-per-scheda')).toBeNull();
    });

    it('i tiri in attesa usano lo slot per scheda', () => {
        pendingRollsSlot().write('[]');
        expect(sessionStorage.getItem(PENDING_ROLLS_KEY)).toBe('[]');
        expect(localStorage.getItem(PENDING_ROLLS_KEY)).toBeNull();
    });

    it('con lo storage pieno o bloccato non lancia: il valore resta in memoria', () => {
        const slot = tabStorageSlot('pf2e-test-pieno');
        vi.stubGlobal('sessionStorage', { getItem: () => null, removeItem: () => undefined, setItem: () => { throw new Error('quota'); } });
        try {
            expect(slot.write('v')).toBe(false);
            expect(slot.read()).toBe('v');
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('lo slot condiviso di sessione continua a usare localStorage', () => {
        const slot = sessionStorageSlot('pf2e-test-condiviso');
        slot.write('y');
        expect(localStorage.getItem('pf2e-test-condiviso')).toBe('y');
        expect(sessionStorage.getItem('pf2e-test-condiviso')).toBeNull();
    });
});
