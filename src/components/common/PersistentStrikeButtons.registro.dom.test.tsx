// @vitest-environment happy-dom
/**
 * QA giro I (riga 12b, verifica dei persistenti degli altri percorsi): il tiro del danno persistente di un Colpo porta il tipo nella formula
 * («2d4 persistent fire»), come i persistenti degli incantesimi, così il dettaglio del registro del GM dice «2d4 fuoco persistente [3, 4]» e non «2d4 [3, 4]».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { PersistentStrikeButtons } from './PersistentStrikeButtons';
import { rollDiceText } from '../../utils/gmRollsLog';
import { localizeSpellDamage } from '../../utils/spellText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const rollDice = vi.fn();
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

const persistent: OptionalRollModifier = {
    id: 'p1', name: 'Elemental Ammunition (Moderate, Fire)', source: 'Elemental Ammunition (Moderate, Fire)', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
    persistentRoll: { base: '2d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
};

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rollDice.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

describe('Persistente del Colpo: il tipo arriva al registro', () => {
    it('la formula del tiro porta il tipo e il dettaglio in italiano lo dice', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => { root.render(<LanguageProvider><PersistentStrikeButtons mods={[persistent]} strikeName="Arco lungo" /></LanguageProvider>); });
        await act(async () => { (container.querySelector('[data-testid="strike-persistent-button"]') as HTMLButtonElement).click(); });
        const [formula] = rollDice.mock.calls[0];
        expect(formula).toBe('2d4 persistent fire');
        expect(localizeSpellDamage(rollDiceText({ formula, rolls: [{ results: [3, 4] }] }), 'it')).toBe('2d4 fuoco persistente [3, 4]');
    });

    it('il danno del compagno (supporto dell\'orso) non è persistente: formula, etichetta e registro lo dicono', async () => {
        localStorage.setItem('pf2e-language', 'it');
        const bear: OptionalRollModifier = {
            id: 'support:pet-bear', name: 'Mauling (Bruno)', source: 'Mauling (Bruno)', sourceIt: 'Sbranare (Bruno)', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            persistentRoll: { base: '1d8', multiplies: false, damageType: 'slashing', criticalOnly: false, nonCriticalOnly: false, fromCompanion: true },
        };
        await act(async () => { root.render(<LanguageProvider><PersistentStrikeButtons mods={[bear]} strikeName="Spada lunga" /></LanguageProvider>); });
        expect(container.querySelectorAll('button')).toHaveLength(1);
        await act(async () => { (container.querySelector('[data-testid="strike-support-button"]') as HTMLButtonElement).click(); });
        const [formula, label, options] = rollDice.mock.calls[0];
        expect(formula).toBe('1d8 slashing');
        expect(label).toBe('Danni del compagno: Spada lunga - Sbranare (Bruno)');
        expect(options.multiply).toBeUndefined();
        expect(localizeSpellDamage(rollDiceText({ formula, rolls: [{ results: [5] }] }), 'it')).toBe('1d8 tagliente [5]');
    });
});
