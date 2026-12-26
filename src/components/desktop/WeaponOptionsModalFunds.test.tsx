// @vitest-environment happy-dom
/**
 * QA 49c708b65, fuori lista g: in Opzioni arma «Compra» si spegne quando i fondi non bastano, come in Opzioni armatura e scudo.
 * Conta il totale di tutte le monete (il cambio e' automatico).
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { WeaponOptionsModal } from './WeaponOptionsModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.unstubAllGlobals(); });

/** Sceglie la Runa di Potenziamento +1 (35 mo) su una spada lunga senza rune e legge «Compra» */
const buyAfterPotency = async (language: 'en' | 'it', currency: Character['currency']) => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    const weapon = getWeapons().find(w => w.name === 'Longsword')!;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider>
            <WeaponOptionsModal character={{ ...createEmptyCharacter(), currency }} weapon={weapon}
                equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: 1 }} onClose={() => undefined} onSave={() => undefined} />
        </LanguageProvider>);
    });
    const select = [...container.querySelectorAll('select')].find(s => [...s.options].some(o => o.textContent?.includes('35 ')))!;
    const option = [...select.options].find(o => o.textContent?.includes('35 '))!;
    await act(async () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const button = container.querySelector<HTMLButtonElement>('.buy-btn')!;
    const result = { label: button.textContent ?? '', disabled: button.disabled, text: container.textContent ?? '' };
    await act(async () => { root.unmount(); });
    container.remove();
    return result;
};

describe.each([['en', en], ['it', italian]] as const)('Opzioni arma, «Compra» e fondi (%s)', (language, strings) => {
    it.each([
        ['nessuna moneta', { cp: 0, sp: 0, gp: 0, pp: 0 }],
        ['34,9 mo in monete diverse', { cp: 0, sp: 49, gp: 0, pp: 3 }],
    ])('%s: spento, con «Fondi insufficienti»', async (_case, currency) => {
        const buy = await buyAfterPotency(language, currency);
        expect(buy.label).toContain('35');
        expect(buy.disabled).toBe(true);
        expect(buy.text).toContain(strings['errors.insufficientFunds']);
    });

    it.each([
        ['35 mo d’oro', { cp: 0, sp: 0, gp: 35, pp: 0 }],
        ['solo platino (cambio automatico)', { cp: 0, sp: 0, gp: 0, pp: 4 }],
        ['solo argento', { cp: 0, sp: 350, gp: 0, pp: 0 }],
    ])('%s: acceso', async (_case, currency) => {
        const buy = await buyAfterPotency(language, currency);
        expect(buy.disabled).toBe(false);
        expect(buy.text).not.toContain(strings['errors.insufficientFunds']);
    });
});
