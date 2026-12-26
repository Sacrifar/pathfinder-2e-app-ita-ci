// @vitest-environment happy-dom
/**
 * B20: nel pannello situazionale il select di Pugno da un Pollice (RollOption con suboptions) dice «Due azioni» / «Tre azioni»
 * in italiano e «Two actions» / «Three actions» in inglese, non «Two» / «Three».
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const monk = (): Character => {
    const f = getFeats().find(x => x.name === 'One-Inch Punch')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 6, feats: [{ featId: f.rawId || f.id, level: 6, source: 'class', slotType: 'class' }] } as Character);
};
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={monk()} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};
const optionTexts = () => Array.from(container.querySelectorAll('select option')).map(o => o.textContent);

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

describe('Pugno da un Pollice nel pannello situazionale', () => {
    it('italiano: «Due azioni» / «Tre azioni»', async () => {
        await mount('it');
        expect(optionTexts()).toEqual(expect.arrayContaining(['Due azioni', 'Tre azioni']));
        expect(optionTexts()).not.toContain('Two');
        expect(optionTexts()).not.toContain('Three');
    });
    it('inglese: «Two actions» / «Three actions»', async () => {
        await mount('en');
        expect(optionTexts()).toEqual(expect.arrayContaining(['Two actions', 'Three actions']));
    });
});
