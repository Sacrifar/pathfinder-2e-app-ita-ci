// @vitest-environment happy-dom
/**
 * AnimistModal: Apparition's Enhancement (livello 4) era uno degli 8 rilevatori che non scattavano mai (slug con l'apostrofo, _id «unknown»):
 * la riga nella lista dei talenti posseduti non compariva mai e il numero del tab «Talenti» non lo contava. Con slug e _id dai dati ora compare
 * e si conta; senza il talento, sopra il livello o con Archetipo Gratuito spento in uno slot di archetipo no.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { getFeatById } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { AnimistModal } from './AnimistModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SLUG = 'apparition\'s-enhancement';
const RAW_ID = getFeatById(SLUG)!.rawId!;

function animist(level: number, featId: string, featLevel: number, slotType: 'class' | 'archetype' = 'class', freeArchetype = false): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = level;
    c.variantRules = { ...c.variantRules, freeArchetype };
    c.feats = [{ featId, level: featLevel, source: 'class', slotType }];
    return c;
}

// i nomi italiani dei talenti arrivano dai file bulk, caricati a parte (vuoti finche' non si attende loadContentTranslations)
await loadContentTranslations();
const ui = { language: 'en' as 'en' | 'it' };

let container: HTMLDivElement;
let root: Root;

/** Testo di tutte le schede del modale (panoramica, apparizioni, pratica, talenti) e badge del tab «Talenti». */
async function renderAll(character: Character): Promise<{ text: string; badge: string }> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
            </LanguageProvider>,
        );
    });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'));
    expect(tabs.length).toBe(4);
    const badge = tabs[3].querySelector('.badge')?.textContent ?? '';
    let text = '';
    for (const tab of tabs) {
        await act(async () => { tab.click(); });
        text += ` ${document.body.textContent ?? ''}`;
    }
    return { text, badge };
}

describe('AnimistModal: Apparition\'s Enhancement', () => {
    beforeEach(() => {
        // lingua fissa (il provider la legge da localStorage: un altro test puo' aver lasciato l'italiano); i test italiani la cambiano in `ui.language`
        ui.language = 'en';
        vi.stubGlobal('localStorage', { getItem: () => ui.language, setItem: () => undefined });
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    it.each([SLUG, RAW_ID])('con il talento (%s) la riga compare e il tab «Talenti» conta 1', async featId => {
        const { text, badge } = await renderAll(animist(4, featId, 4));
        expect(text).toContain('After casting a spell, +1d6 spirit damage');
        expect(text).not.toContain('After casting spell');
        expect(badge).toBe('(1)');
    });

    it.each([SLUG, RAW_ID])('nome del talento (%s): in inglese con l\'apostrofo, in italiano quello italiano dei dati', async featId => {
        const en = await renderAll(animist(4, featId, 4));
        expect(en.text).toContain('Apparition\'s Enhancement');
        expect(en.text).not.toContain('Apparitions Enhancement'); // il nome senza apostrofo non esiste: non si traduceva e restava inglese
        act(() => root.render(<></>));
        ui.language = 'it';
        const it = await renderAll(animist(4, featId, 4));
        expect(it.text).toContain('Potenziamento dell\'Apparizione');
        expect(it.text).toContain('Dopo aver lanciato un incantesimo, +1d6 danni spirituali'); // GLOSSARIO-IT: spirit = spirituale
        expect(it.text).not.toContain('Dopo lanciare incantesimo');
        expect(it.text).not.toContain('Apparition\'s Enhancement');
    });

    it('senza il talento: niente riga, conteggio 0', async () => {
        const { text, badge } = await renderAll(animist(4, 'double-slice', 1));
        expect(text).not.toContain('+1d6 spirit damage');
        expect(badge).toBe('(0)');
    });

    it('talento sopra il livello della scheda, o in uno slot di archetipo con Archetipo Gratuito spento: niente riga, conteggio 0', async () => {
        for (const c of [animist(2, SLUG, 4), animist(4, SLUG, 4, 'archetype', false)]) {
            const { text, badge } = await renderAll(c);
            expect(text).not.toContain('+1d6 spirit damage');
            expect(badge).toBe('(0)');
            act(() => root.render(<></>));
        }
    });
});
