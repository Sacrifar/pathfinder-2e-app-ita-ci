// @vitest-environment happy-dom
/**
 * Il selettore del «tratto del giorno» del Giuramento del Difensore (pannello situazionale) usa le etichette dei tratti:
 * italiano «Aberrazione / Drago / Immondo / Non morto», inglese «Aberration / Dragon / Fiend / Undead».
 * Lo stesso vale per le scelte dell'offerta alleata (effectChoiceOptions).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { getAllyBuffEntry } from '../../data/allyBuffCatalog';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { effectChoiceOptions } from '../../utils/effectChoiceLabels';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const champion = (): Character => {
    const f = getFeats().find(x => x.name === 'Oath of the Defender')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 6, feats: [{ featId: f.rawId || f.id, level: 2, source: 'class', slotType: 'class' }] } as Character);
};
const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={champion()} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};
const optionTexts = () => Array.from(container.querySelectorAll('select option')).map(o => o.textContent);
const dict = (language: 'en' | 'it') => (k: string) => ((language === 'en' ? en : itDict) as Record<string, string>)[k] ?? k;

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

describe('Giuramento del Difensore: etichette dei tratti', () => {
    it('pannello situazionale in italiano: tratti tradotti', async () => {
        await mount('it');
        expect(optionTexts()).toEqual(expect.arrayContaining(['Aberrazione', 'Drago', 'Nefando', 'Non morto']));
        expect(optionTexts()).not.toContain('Aberration');
        expect(optionTexts()).not.toContain('Undead');
    });
    it('pannello situazionale in inglese: tratti in inglese', async () => {
        await mount('en');
        expect(optionTexts()).toEqual(expect.arrayContaining(['Aberration', 'Dragon', 'Fiend', 'Undead']));
        expect(optionTexts()).not.toContain('Aberrazione');
    });
    it('scelte dell\'offerta alleata: italiano e inglese', () => {
        const c = getAllyBuffEntry('aura:champion:oath-of-the-defender')!.choices![0];
        const labels = (l: 'en' | 'it') => effectChoiceOptions(c, dict(l), l).map(o => o.label);
        expect(labels('it')).toEqual(['Aberrazione', 'Celestiale', 'Drago', 'Nefando', 'Non morto']);
        expect(labels('en')).toEqual(['Aberration', 'Celestial', 'Dragon', 'Fiend', 'Undead']);
    });
});
