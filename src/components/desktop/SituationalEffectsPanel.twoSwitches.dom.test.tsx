// @vitest-environment happy-dom
/**
 * QA n264 FL-3: una regola che chiede due spunte (implemento impugnato + Intensificare la Vulnerabilità) sta sotto entrambe le
 * righe del pannello. Con una sola accesa non dà nulla: non è fra i «Modificatori opzionali per un tiro» e la riga accesa non
 * la elenca; la riga spenta dice cosa darebbe.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types';
import { classes, ancestries } from '../../data';
import { LanguageProvider } from '../../hooks/useLanguage';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setSituationToggle } from '../../utils/situationalToggles';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const thaumaturge = (...toggles: string[]): Character => toggles.reduce(
    (c, atom) => recalculateCharacter(setSituationToggle(c, atom, true)),
    recalculateCharacter({
        ...createEmptyCharacter(),
        classId: classes.find(c => c.name === 'Thaumaturge')!.id,
        level: 9,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id,
        thaumaturgeImplements: { implements: ['lantern'] },
    } as unknown as Character),
);

const mount = async (character: Character) => {
    localStorage.setItem('pf2e-language', 'it');
    await act(async () => { root.render(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>); });
};
/** Il testo della riga di una spunta del pannello, cercata per l'inizio del suo nome */
const row = (name: string) => Array.from(container.querySelectorAll('.situational-group'))
    .find(g => g.querySelector('.situational-toggle strong')?.textContent?.startsWith(name))?.textContent ?? '';
/** Il riquadro «Modificatori opzionali per un tiro» */
const ticks = () => Array.from(container.querySelectorAll('.situational-roll'))
    .find(g => g.querySelector('strong')?.textContent === 'Modificatori opzionali per un tiro')?.textContent ?? '';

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

describe('Pannello situazionale: una regola dietro due spunte', () => {
    it('lanterna ad aura accesa e Intensificare spenta: il +2 non è offerto per il tiro né elencato nelle righe accese', async () => {
        await mount(thaumaturge('implement-held', 'self:effect:lantern-aura'));
        expect(ticks()).toContain('Beneficio Iniziato');
        expect(ticks()).not.toContain('Intensificare la Vulnerabilità');
        expect(row('Impugni un implemento')).not.toContain('Intensificare la Vulnerabilità');
        // La riga spenta di Intensificare dice ancora cosa darebbe
        expect(row('Vulnerabilità intensificata, lanterna')).toContain('Intensificare la Vulnerabilità');
    });

    it('con Intensificare accesa il +2 è offerto per il tiro', async () => {
        await mount(thaumaturge('implement-held', 'self:effect:lantern-aura', 'self:effect:intensify-lantern'));
        expect(ticks()).toContain('Intensificare la Vulnerabilità');
    });
});
