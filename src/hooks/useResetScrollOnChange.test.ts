import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useResetScrollOnChange } from './useResetScrollOnChange';

// Non c'è un DOM nei test: si simula il comportamento di useLayoutEffect (esegue l'effetto solo se le dipendenze cambiano).
// Niente vi.mock('react'): con isolate:false il mock resterebbe nel registro del worker e il hook (già importato in cache dai
// componenti di altri file, con il React vero) non lo vedrebbe mai ("Invalid hook call"). Si sostituisce invece il dispatcher
// di React, che i hook veri consultano a ogni chiamata, e lo si ripristina a fine test.
const slot: { deps?: readonly unknown[] } = {};
type Dispatcher = { useLayoutEffect?: (fn: () => void, deps: readonly unknown[]) => void } | null;
const internals = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: Dispatcher } } })
    .__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
let previous: Dispatcher = null;

describe('useResetScrollOnChange', () => {
    beforeEach(() => {
        slot.deps = undefined;
        previous = internals.current;
        internals.current = {
            useLayoutEffect: (fn, deps) => {
                const changed = !slot.deps || deps.some((d, i) => !Object.is(d, slot.deps![i]));
                slot.deps = deps;
                if (changed) fn();
            },
        };
    });
    afterEach(() => { internals.current = previous; });

    it('seleziona A, scorre il dettaglio a 200, seleziona B -> scrollTop 0', () => {
        const el = { scrollTop: 0 };
        const ref = { current: el as unknown as HTMLElement };
        useResetScrollOnChange(ref, 'A');
        el.scrollTop = 200;
        useResetScrollOnChange(ref, 'B');
        expect(el.scrollTop).toBe(0);
    });

    it('stessa selezione (re-render) non tocca lo scroll', () => {
        const el = { scrollTop: 0 };
        const ref = { current: el as unknown as HTMLElement };
        useResetScrollOnChange(ref, 'A');
        el.scrollTop = 200;
        useResetScrollOnChange(ref, 'A');
        expect(el.scrollTop).toBe(200);
    });

    it('ref non ancora montato: nessun errore', () => {
        expect(() => useResetScrollOnChange({ current: null }, 'A')).not.toThrow();
    });
});
