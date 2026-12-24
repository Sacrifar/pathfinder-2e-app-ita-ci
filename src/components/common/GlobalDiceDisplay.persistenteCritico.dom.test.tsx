// @vitest-environment happy-dom
/**
 * Danno persistente «solo su colpo critico» di un incantesimo, nel percorso reale: il pulsante della finestra dadi (handleSpellPersistentRoll, `on: 'criticalHit'`),
 * poi il tiro come lo pubblica la sessione (sessionRollPayload) e come lo legge il GM (etichetta in IT/EN, tiro di danno, formula con il tipo in italiano).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';
import { sessionRollPayload } from '../../services/gmSessionLogic';
import type { SpellRollData } from '../../types/dice';
import { rollDiceText } from '../../utils/gmRollsLog';
import { localizedRollLabel } from '../../utils/rollLabel';
import { localizeSpellDamage } from '../../utils/spellText';
import { isDamageRoll } from './DamageFormula';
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

const acidSplash: SpellRollData = {
    spellId: 'acid-splash', spellName: 'Acid Splash', rank: 1, damage: '1d6 acid', spellAttack: 7, spellDC: 17, castTime: '2', requiresAttackRoll: true,
    nameParts: [{ en: 'Acid Splash', it: 'Spruzzo Acido' }],
    conditionalPersistent: [{ on: 'criticalHit', damage: '1 persistent acid' }],
} as SpellRollData;

beforeEach(async () => {
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
});
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); vi.restoreAllMocks(); });

describe('danno persistente «solo su colpo critico» (Spruzzo Acido): dal pulsante al registro del GM', () => {
    it('il tiro del pulsante arriva al GM con etichetta IT/EN con l\'esito, tiro di danno e tipo in italiano', async () => {
        await act(async () => { api.openDiceBoxWithSpell(acidSplash); });
        const button = Array.from(container.querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').startsWith('Persistent damage (only on a critical hit)')) as HTMLButtonElement;
        expect(button, 'pulsante del persistente sul colpo critico').toBeDefined();
        await act(async () => { button.click(); });
        const roll = api.rolls[api.rolls.length - 1];
        expect(roll.formula).toBe('1 persistent acid');
        // come lo pubblica la sessione (JSON) e come lo legge il GM
        const published = sessionRollPayload(roll, { uid: 'u', rollerName: 'r', characterName: 'Mago', perception: 0, visibility: 'public' });
        expect(localizedRollLabel(published, k => itStrings[k] ?? k, 'it')).toBe('Danno persistente (solo su colpo critico): Spruzzo Acido');
        expect(localizedRollLabel(published, k => en[k] ?? k, 'en')).toBe('Persistent damage (only on a critical hit): Acid Splash');
        expect(isDamageRoll(published)).toBe(true);
        expect(localizeSpellDamage(rollDiceText(published), 'it')).toMatch(/^1 acido persistente/);
        expect(localizeSpellDamage(rollDiceText(published), 'en')).toMatch(/^1 persistent acid/);
    });
});
