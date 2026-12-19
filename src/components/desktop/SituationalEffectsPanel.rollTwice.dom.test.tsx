// @vitest-environment happy-dom
/**
 * «Tira due volte»: il promemoria «una volta all'ora» di Ascended Celestial compare nell'elenco «prossimo tiro» del pannello situazionale
 * (dove la spunta della Volontà si arma) solo mentre la spunta è armata, in italiano e in inglese; si spegne con la spunta.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { listOptionalRollModifiers } from '../../utils/situationalEffects';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const character = (): Character => {
    const f = getFeats().find(x => x.id === 'ascended-celestial-dedication')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, feats: [{ featId: f.rawId || f.id, level: f.level ?? 12, source: 'class', slotType: 'class' }] } as Character);
};
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={character()} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};
const reminders = () => Array.from(container.querySelectorAll('.optional-tick-reminder')).map(el => el.textContent ?? '');
/** The only tick of the character is the Will one: the first checkbox of the «next roll» list (its source name is translated in Italian) */
const checkbox = () => container.querySelector('.situational-roll label.situational-toggle input[type="checkbox"]') as HTMLInputElement | null;

beforeEach(() => {
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
});

describe('elenco «prossimo tiro» del pannello: promemoria delle spunte', () => {
    it('la spunta della Volontà è nell\'elenco, senza promemoria finché non è armata', async () => {
        await mount('en');
        expect(checkbox()).toBeTruthy();
        expect(checkbox()!.checked).toBe(false);
        expect(reminders()).toEqual([]);
    });
    it('armata: compare «Una volta all\'ora…» (it) / «Once per hour…» (en); disarmata sparisce', async () => {
        await mount('it');
        const tick = listOptionalRollModifiers(character()).find(m => m.reminderKey === 'situational.ascendedCelestialWill')!;
        await act(async () => { setArmedModifier(tick, true); });
        expect(checkbox()!.checked).toBe(true);
        expect(reminders()).toEqual([expect.stringMatching(/^Una volta all'ora/)]);
        await act(async () => { setArmedModifier(tick, false); });
        expect(reminders()).toEqual([]);
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await mount('en');
        await act(async () => { setArmedModifier(tick, true); });
        expect(reminders()).toEqual([expect.stringMatching(/^Once per hour/)]);
    });
});
