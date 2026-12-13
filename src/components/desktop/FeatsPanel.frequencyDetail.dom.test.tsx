// @vitest-environment happy-dom
/**
 * Fix QA giro H (C), righe 8b e 8d: la frequenza che un talento cambia (Ancillary Motes: Crystalline Dust 2 volte al giorno; Unbelievable Luck: Accidental Shot una volta all'ora) si legge nel
 * DETTAGLIO del talento che si apre dalla scheda (scheda «Talenti», `detailFirst`): clic sulla riga → dettaglio con la riga «Frequenza: …». Dalla barra dei livelli lo stesso clic apre invece
 * il selettore dello slot (modifica): è per questo che il QA non trovava la riga.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { FeatsPanel } from './FeatsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const entry = (slug: string, level: number, source: CharacterFeat['source'] = 'ancestry'): CharacterFeat => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, source, slotType: source === 'ancestry' ? 'ancestry' : 'archetype' } as CharacterFeat;
};
const sheet = (level: number, feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats } as unknown as Character);

const openRow = async (c: Character, name: RegExp, onFeatClick = vi.fn()) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><FeatsPanel character={c} onFeatClick={onFeatClick} hideBrowse detailFirst /></DiceRollerProvider></LanguageProvider>); });
    const row = Array.from(container.querySelectorAll<HTMLElement>('.feat-item')).find(r => name.test(r.textContent ?? ''));
    expect(row, `riga ${name}`).toBeTruthy();
    await act(async () => { row!.click(); });
    return onFeatClick;
};

describe('Frequenza nel dettaglio del talento aperto dalla scheda', () => {
    it('Ancillary Motes: il dettaglio di Extraplanar Haze (Crystalline Dust) dice 2 volte al giorno; il clic non apre il selettore dello slot', async () => {
        const onFeatClick = await openRow(sheet(9, [entry('extraplanar-haze', 5), entry('ancillary-motes', 9)]), /Extraplanar Haze/i);
        expect(onFeatClick).not.toHaveBeenCalled();
        const text = document.querySelector('.modal-overlay')?.textContent ?? '';
        expect(text).toMatch(/Frequency: 2 times per day/);
        // fix QA giro H (D), nota 2: una sola frequenza, quella effettiva con la sua fonte; la base del talento («Frequency once per day») non si ripete
        expect(text.match(/Frequency/g)).toHaveLength(1);
        expect(text).not.toMatch(/Frequency\s*once per day/i);
    });
    it('senza un talento che cambia la frequenza, la riga base del talento resta (Extraplanar Haze da solo: una volta al giorno)', async () => {
        await openRow(sheet(5, [entry('extraplanar-haze', 5)]), /Extraplanar Haze/i);
        expect(document.querySelector('.modal-overlay')?.textContent).toMatch(/Frequency\s*once per day/i);
    });
    it('Unbelievable Luck: il dettaglio dice che Accidental Shot si usa una volta all\'ora', async () => {
        const onFeatClick = await openRow(sheet(8, [entry('unbelievable-luck', 8, 'class')]), /Unbelievable Luck/i);
        expect(onFeatClick).not.toHaveBeenCalled();
        const text = document.querySelector('.modal-overlay')?.textContent ?? '';
        expect(text).toContain('Accidental Shot');
        expect(text).toContain('once per hour');
    });
});
