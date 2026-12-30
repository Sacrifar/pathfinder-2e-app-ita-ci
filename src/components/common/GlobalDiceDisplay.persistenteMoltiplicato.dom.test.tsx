// @vitest-environment happy-dom
/**
 * QA giro I-3 (5c): nel pannello dei dadi LOCALE il dettaglio del persistente moltiplicato (critico ×2 / triplo ×3, Proiettile Erosivo) usciva in inglese
 * («(2d6 persistent acid) ×2 = 14») mentre il registro del GM lo scrive in italiano («(2d6 acido persistente) ×2»): stessa funzione del registro, `localizeSpellDamage`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { SpellRollData } from '../../types/dice';
import { planMultipliedRoll } from '../../utils/diceFormula';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const acidSplash = {
    spellId: 'acid-splash', spellName: 'Acid Splash', rank: 1, damage: '1d6 acid', spellAttack: 7, spellDC: 17, castTime: '2', requiresAttackRoll: true,
    nameParts: [{ en: 'Acid Splash', it: 'Spruzzo Acido' }],
} as SpellRollData;

const mount = async (lang: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', lang);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); vi.restoreAllMocks(); });
beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.5); });

const rollCritical = async () => {
    // I dadi 3D non ci sono nel test: si aspetta che il pannello lo sappia, così il totale non resta nascosto in attesa dei dadi
    await act(async () => { await new Promise(r => setTimeout(r, 100)); });
    // La finestra dei dadi deve essere aperta (come quando si preme il pulsante di un incantesimo); poi il tiro del persistente moltiplicato
    await act(async () => { api.openDiceBoxWithSpell(acidSplash); });
    await act(async () => { api.rollDice('2d6 persistent acid', 'Persistente', { multiply: planMultipliedRoll('2d6 persistent acid', 2), element: 'acid' }); });
    // Senza dadi 3D il tiro non «atterra» da solo: si dichiara chiuso come fa il pannello quando i dadi non arrivano
    await act(async () => { api.settlePendingRolls(); });
    return container.querySelector('.dice-multiply-breakdown')?.textContent ?? '';
};

describe('persistente moltiplicato nel pannello dei dadi locale', () => {
    it('in italiano il dettaglio dice «acido persistente»', async () => {
        await mount('it');
        const text = await rollCritical();
        expect(text).toMatch(/^\(2d6 acido persistente\) ×2 = \d+$/);
    });
    it('in inglese resta «persistent acid»', async () => {
        await mount('en');
        expect(await rollCritical()).toMatch(/^\(2d6 persistent acid\) ×2 = \d+$/);
    });
});
