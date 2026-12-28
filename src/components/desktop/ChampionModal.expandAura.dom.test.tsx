// @vitest-environment happy-dom
/**
 * Espandere l'Aura (Player Core 2, talento 6) è un'azione a tempo (30 ft fino al prossimo turno; 1 minuto dal 10°; fino al congedo dal 16°):
 * la finestra del Campione mostra il raggio di 4,5 m e il 9 m solo come nota, mai come raggio di partenza.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { classes } from '../../data';
import { getFeats } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ChampionModal } from './ChampionModal';

const state = vi.hoisted(() => ({ language: 'it' as 'en' | 'it' }));
vi.mock('../../hooks/useLanguage', async importOriginal => ({
    ...(await importOriginal<Record<string, unknown>>()),
    useLanguage: () => ({
        language: state.language,
        t: (k: string) => ((state.language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k,
    }),
    useLocalizedName: () => (e: { name: string; nameIt?: string }) => (state.language === 'it' ? e.nameIt || e.name : e.name),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    state.language = 'it';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

// La causa (Giustizia) serve alla scheda Reazione per mostrare il raggio
const champion = (feats: string[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Champion')!.id, classSpecializationId: 'justice', level: 8,
    feats: feats.map(id => ({ featId: getFeats().find(f => f.id === id)!.id, level: 6, slotType: 'class', source: 'class' })),
} as unknown as Character);

// Le tre schede che scrivono il raggio, nell'ordine dei bottoni in cima alla finestra
const TABS = { overview: 0, reaction: 1, aura: 2 } as const;
const open = async (c: Character, language: 'en' | 'it'): Promise<void> => {
    state.language = language;
    await act(async () => { root.render(<ChampionModal key={language} isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
};
const text = async (tab: keyof typeof TABS): Promise<string> => {
    await act(async () => { (document.body.querySelectorAll('.champion-tab')[TABS[tab]] as HTMLElement).click(); });
    return document.body.querySelector(`.${tab}-tab`)?.textContent ?? '';
};

describe('Campione: raggio dell\'aura nella finestra', () => {
    it('con Espandere l\'Aura, panoramica: 4,5 m, e 9 m solo come nota', async () => {
        await open(champion(['expand-aura']), 'it');
        expect(await text('overview')).toContain('4,5 m (9 m con Espandere l\'Aura)');
    });

    it('scheda Reazione: il raggio richiesto è 4,5 m', async () => {
        await open(champion(['expand-aura']), 'it');
        const reaction = await text('reaction');
        expect(reaction).toContain('4,5 m (9 m con Espandere l\'Aura)');
        expect(reaction).not.toContain('9 m (9 m');
    });

    it('scheda Aura, in italiano e in inglese: l\'emanazione è di 4,5 m', async () => {
        await open(champion(['expand-aura']), 'it');
        const it = await text('aura');
        expect(it).not.toContain('emanazione di 9 m');
        expect(it).toContain('emanazione di 4,5 m (9 m con Espandere l\'Aura)');
        await open(champion(['expand-aura']), 'en');
        const en = await text('aura');
        expect(en).not.toContain('30-foot emanation');
        expect(en).toContain('15-foot emanation (30 ft with Expand Aura)');
    });

    it('senza il talento: 4,5 m e nessuna nota', async () => {
        await open(champion([]), 'it');
        for (const tab of ['overview', 'reaction', 'aura'] as const) {
            const shown = await text(tab);
            expect(shown).toContain('4,5 m');
            expect(shown).not.toContain('Espandere');
        }
    });
});
