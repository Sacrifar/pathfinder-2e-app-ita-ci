// @vitest-environment happy-dom
/**
 * Lotto I3 (revisione di #202): i pulsanti dei tiri propri di una bacchetta nominata sono localizzati («1d6 fuoco persistente»), e il registro del GM riceve parti bilingui `{en, it}`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { WandRollButtons } from './WandRollButtons';
import { rollDiceText } from '../../../utils/gmRollsLog';
import { isDamageRoll } from '../../common/DamageFormula';
import { localizeSpellDamage } from '../../../utils/spellText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const rollDice = vi.fn();
vi.mock('../../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rollDice.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const render = async (lang: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', lang);
    await act(async () => {
        root.render(<LanguageProvider><WandRollButtons wandName="Wand of Smoldering Fireballs (3rd-Rank Spell)" wandNameIt="Bacchetta di Palle di Fuoco Fumanti"
            rolls={[{ formula: '1d6', type: 'fire', persistent: true }, { formula: '14', type: 'void', persistent: false }]} /></LanguageProvider>);
    });
};

describe('Tiri propri della bacchetta nominata: testo localizzato', () => {
    it('in italiano il pulsante dice «1d6 fuoco persistente» e il valore fisso «14 vuoto»', async () => {
        await render('it');
        expect(container.querySelector('[data-testid="wand-own-roll"]')!.textContent).toBe('1d6 fuoco persistente');
        expect(container.querySelector('[data-testid="wand-own-fixed"]')!.textContent).toBe('14 vuoto');
    });
    it('il tiro manda al registro etichetta italiana e parti bilingui', async () => {
        await render('it');
        await act(async () => { (container.querySelector('[data-testid="wand-own-roll"]') as HTMLButtonElement).click(); });
        const [formula, label, opts] = rollDice.mock.calls[0];
        // QA giro I, riga 12b: il dettaglio del registro del GM dice il tipo («1d6 fuoco persistente [2]»), come i tiri di danno degli incantesimi:
        // la formula porta il tipo («1d6 persistent fire», convenzione dei persistenti degli incantesimi) e il tiro è marcato di danno (`element`)
        expect(formula).toBe('1d6 persistent fire');
        expect(opts.element).toBe('fire');
        const detail = rollDiceText({ formula, rolls: [{ results: [2] }] });
        expect(isDamageRoll({ element: opts.element, formula })).toBe(true);
        expect(localizeSpellDamage(detail, 'it')).toBe('1d6 fuoco persistente [2]');
        expect(label).toBe('Bacchetta di Palle di Fuoco Fumanti: 1d6 fuoco persistente');
        expect(opts.labelParts).toContainEqual({ en: '1d6 persistent fire', it: '1d6 fuoco persistente' });
        expect(opts.labelParts).toContainEqual({ en: 'Wand of Smoldering Fireballs (3rd-Rank Spell)', it: 'Bacchetta di Palle di Fuoco Fumanti' });
    });
    it('i danni propri sono introdotti da una didascalia (fix QA R1: mai un «5 tagliente» nudo accanto a Lancia)', async () => {
        await render('it');
        expect(container.querySelector('[data-testid="wand-own-caption"]')!.textContent).toContain('Danno della bacchetta quando il testo si applica');
    });
    it('la didascalia dei danni propri in inglese', async () => {
        await render('en');
        expect(container.querySelector('[data-testid="wand-own-caption"]')!.textContent).toContain('Wand damage when its text applies');
    });
    it('in inglese resta «1d6 persistent fire»', async () => {
        await render('en');
        expect(container.querySelector('[data-testid="wand-own-roll"]')!.textContent).toBe('1d6 persistent fire');
    });
});
