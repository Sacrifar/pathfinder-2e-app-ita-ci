import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createElement, mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Coins } from '../../utils/currencySpend';
import { CurrencyEditor } from './CurrencyEditor';

// Il wrapper con stato rimanda la prop `currency`, come fa la scheda: senza, «scrivi 137» non proverebbe nulla.
let latest: Coins = { pp: 0, gp: 0, sp: 0, cp: 0 };
function Harness({ start }: { start: Coins }) {
    const [currency, setCurrency] = useState(start);
    latest = currency;
    return createElement(CurrencyEditor, { currency, onChange: setCurrency });
}

describe('CurrencyEditor', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; vi.unstubAllGlobals(); });

    const mount = (start: Coins) => {
        vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
        root = mountFake();
        root.render(createElement(LanguageProvider, null, createElement(Harness, { start })));
        const pr = (n: FakeNode) => root!.props(n);
        const call = (n: FakeNode, name: string, arg?: unknown) => act(() => { (pr(n)[name] as (e?: unknown) => void)(arg); });
        const editBtn = () => root!.find('button').find(b => String(pr(b).className) === 'edit-currency-btn')!;
        const coinInput = (i: number) => root!.find('input').filter(n => String(pr(n).className).startsWith('currency-input'))[i];
        const quickInput = () => root!.find('input').find(n => String(pr(n).className).startsWith('currency-quick-input'))!;
        const btn = (cls: string) => root!.find('button').find(b => String(pr(b).className).includes(cls))!;
        const type = (n: FakeNode, v: string) => call(n, 'onChange', { target: { value: v } });
        act(() => { (pr(editBtn()).onClick as () => void)(); });
        return { pr, call, coinInput, quickInput, btn, type };
    };

    it('mostra campo di testo numerico (inputMode numeric) per ogni moneta', () => {
        const { coinInput, pr } = mount({ pp: 0, gp: 15, sp: 0, cp: 0 });
        expect(pr(coinInput(1)).inputMode).toBe('numeric');
        expect(pr(coinInput(1)).value).toBe('15');
    });

    it('valore esatto: scrivere 137 imposta 137', () => {
        const { coinInput, type } = mount({ pp: 0, gp: 15, sp: 0, cp: 0 });
        type(coinInput(1), '137');
        expect(latest.gp).toBe(137);
    });

    it('cancella e riscrivi: il campo resta vuoto, non salta a 0, poi 42 (non 042)', () => {
        const { coinInput, type, pr, call } = mount({ pp: 0, gp: 15, sp: 0, cp: 0 });
        type(coinInput(1), '');
        expect(pr(coinInput(1)).value).toBe('');
        type(coinInput(1), '4');
        type(coinInput(1), '42');
        expect(pr(coinInput(1)).value).toBe('42');
        expect(latest.gp).toBe(42);
        // blur con campo vuoto = 0
        type(coinInput(1), '');
        call(coinInput(1), 'onBlur');
        expect(latest.gp).toBe(0);
        expect(pr(coinInput(1)).value).toBe('0');
    });

    it.each(['1a2-', '2,5', '1.5', '-5'])('rifiuta «%s»: valore non applicato e avviso, niente numero creato dal nulla', (raw) => {
        const { coinInput, type, pr } = mount({ pp: 0, gp: 0, sp: 7, cp: 0 });
        type(coinInput(2), raw);
        expect(latest.sp).toBe(7);
        expect(pr(coinInput(2)).value).toBe(raw);
        expect(pr(coinInput(2))['aria-invalid']).toBe(true);
        expect(root!.find('div').some(d => root!.props(d).role === 'alert')).toBe(true);
    });

    it('un importo non valido nel campo rapido disabilita Spendi/Ricevi e mostra l\'avviso', () => {
        const { quickInput, btn, type, pr } = mount({ pp: 0, gp: 5, sp: 0, cp: 0 });
        type(quickInput(), '2,5');
        expect(pr(btn('spend')).disabled).toBe(true);
        expect(pr(btn('receive')).disabled).toBe(true);
        expect(root!.find('div').some(d => root!.props(d).role === 'alert')).toBe(true);
    });

    it('i pulsanti ± hanno un\'etichetta parlante (chiavi i18n)', () => {
        const { pr } = mount({ pp: 0, gp: 5, sp: 0, cp: 0 });
        const labels = root!.find('button').map(b => String(pr(b)['aria-label'] ?? ''));
        expect(labels).toContain('Remove 1 GP');
        expect(labels).toContain('Add 1 GP');
    });

    it('Spendi e Ricevi dal campo Importo', () => {
        const { quickInput, btn, type, call } = mount({ pp: 0, gp: 1, sp: 0, cp: 0 });
        type(quickInput(), '5');
        // moneta predefinita: mo; scelgo ma
        const select = root!.find('select')[0];
        call(select, 'onChange', { target: { value: 'sp' } });
        call(btn('spend'), 'onClick');
        expect(latest).toEqual({ pp: 0, gp: 0, sp: 5, cp: 0 });
        type(quickInput(), '3');
        call(btn('receive'), 'onClick');
        expect(latest.sp).toBe(8);
    });

    it('spesa oltre il disponibile: avviso e nessuna modifica', () => {
        const { quickInput, btn, type, call } = mount({ pp: 0, gp: 1, sp: 0, cp: 0 });
        type(quickInput(), '2');
        call(btn('spend'), 'onClick');
        expect(latest).toEqual({ pp: 0, gp: 1, sp: 0, cp: 0 });
        expect(root!.find('div').some(d => root!.props(d).role === 'alert')).toBe(true);
    });
});
