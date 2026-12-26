// @vitest-environment happy-dom
/** Innati che si lanciano solo in uno stato del personaggio: spunta sulla riga, o l'effetto della libreria quando c'è. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { loadContentTranslations } from '../../../data/i18n';
import { getEffectById } from '../../../data/effectLibrary';
import { createEmptyCharacter, type Character } from '../../../types/character';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { SpellsPanel } from '../SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
await loadContentTranslations();

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

/** Il talento d'archetipo con la Dedizione che richiede */
const withFeat = (featId: string, dedication: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-innati-stato', level: 12, ...extra,
    feats: [
        { featId: dedication, level: 2, source: 'class', slotType: 'class', choices: [] },
        { featId, level: 8, source: 'class', slotType: 'class', choices: [] },
    ],
});

function Harness({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    return <SpellsPanel character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} />;
}

const mount = async (character: Character) => {
    localStorage.setItem('pf2e-language', 'it');
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness start={character} /></DiceRollerProvider></LanguageProvider>); });
    const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement | undefined;
    if (tab) await act(async () => { tab.click(); });
};

const castButtons = () => Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-row button.innate-spell'));
const texts = (testId: string) => Array.from(container.querySelectorAll(`[data-testid="${testId}"]`)).map(e => e.textContent ?? '');

describe('innati che aspettano uno stato', () => {
    // Accursed Magic: «only while within your curse maelstrom state» (nessun effetto in libreria: spunta sulla riga)
    it('Accursed Magic: Lancia spento finché non spunti lo stato; la spunta vale per le tre righe', async () => {
        await mount(withFeat('accursed-magic', 'curse-maelstrom-dedication'));
        expect(castButtons().map(b => b.disabled)).toEqual([true, true, true]);
        expect(texts('innate-state')[0]).toContain('solo nello stato di Vortice della Maledizione');
        await act(async () => { container.querySelector<HTMLInputElement>('[data-testid="innate-state"] input')!.click(); });
        expect(castButtons().map(b => b.disabled)).toEqual([false, false, false]);
    });

    // Desperate Wish: «only while in sentinel form»: lo stato è l'effetto Trasformazione Stellare della libreria
    it('Desperate Wish: aspetta l’effetto della libreria, che esiste davvero', async () => {
        expect(getEffectById('JmAYeBSVvr5QMNis')?.name).toBe('Starlit Transformation');
        await mount(withFeat('desperate-wish', 'starlit-sentinel-dedication'));
        expect(castButtons().map(b => b.disabled)).toEqual([true]);
        expect(texts('innate-needs-effect')[0]).toContain('attiva l’effetto «');
    });

    it('Desperate Wish con l’effetto attivo: si lancia', async () => {
        await mount(withFeat('desperate-wish', 'starlit-sentinel-dedication', { activeEffects: [{ id: 'x', effectId: 'JmAYeBSVvr5QMNis' }] }));
        expect(castButtons().map(b => b.disabled)).toEqual([false]);
        expect(texts('innate-needs-effect')).toEqual([]);
    });
});
