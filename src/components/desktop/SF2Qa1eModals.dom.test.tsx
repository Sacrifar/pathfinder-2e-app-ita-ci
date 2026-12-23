// @vitest-environment happy-dom
/**
 * SF2 QA1-E (B13, B15): i modali dell'Archetipo Spadaccino e del Taumaturgo, in italiano, senza nomi o frasi in inglese.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { loadContentTranslations } from '../../data/i18n';
import { getContentNameIt } from '../../data/translations';
import { setArchetypeStyle } from '../../utils/swashbucklerArchetype';
import { SwashbucklerArchetypeModal } from './SwashbucklerArchetypeModal';
import { ThaumaturgeModal } from './ThaumaturgeModal';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', async () => {
    const actual = await vi.importActual<typeof import('../../hooks/useLanguage')>('../../hooks/useLanguage');
    return {
        ...actual,
        useLanguage: () => ({ language: lang.value, t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k }),
        useLocalizedFeatName: () => (n: string) => (lang.value === 'it' ? getContentNameIt('feat', n) ?? n : n),
        useLocalizedName: () => (e: { name: string; nameIt?: string }) => (lang.value === 'it' && e.nameIt ? e.nameIt : e.name),
        useLocalizedDescription: () => (e: { description?: string; descriptionIt?: string }) => (lang.value === 'it' && e.descriptionIt ? e.descriptionIt : e.description ?? ''),
    };
});
vi.mock('./PlanChoiceSummary', () => ({ PlanChoiceSummary: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const swash = (): Character => {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = 12;
    c.feats = [
        { featId: 'swashbuckler-dedication', level: 2, source: 'class' },
        { featId: 'evasiveness', level: 12, source: 'class' },
        { featId: "swashbuckler's-riposte", level: 6, source: 'class' },
        { featId: "swashbuckler's-speed", level: 8, source: 'class' },
    ] as Character['feats'];
    return setArchetypeStyle(c, 'battledancer');
};

const tabTexts = async (render: () => React.ReactElement, tabSelector: string): Promise<string[]> => {
    await act(async () => { root.render(render()); });
    const texts: string[] = [document.body.textContent ?? ''];
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>(tabSelector));
    for (const tab of tabs) {
        await act(async () => { tab.click(); });
        texts.push(document.body.textContent ?? '');
    }
    return texts;
};

describe('modali di classe in italiano (SF2 QA1-E)', () => {
    beforeEach(async () => {
        await loadContentTranslations();
        lang.value = 'it';
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
    });

    it('B15: Archetipo Spadaccino, tutte le schede: nomi dei talenti, azioni Bravado e frasi in italiano', async () => {
        const texts = await tabTexts(() => <SwashbucklerArchetypeModal isOpen onClose={() => undefined} character={swash()} onCharacterUpdate={() => undefined} />, 'button.swashbuckler-archetype-tab');
        const all = texts.join('\n');
        expect(all).toContain('Dedizione dello Spadaccino');
        expect(all).toContain('Dedizione acquisita');
        expect(all).not.toMatch(/Swashbuckler Dedication|Evasiveness|Swashbuckler's (Speed|Riposte)|Opportune|Dedicazion|fanciulla|finisher|il risorsa|Dedication Taken/);
        expect(all).not.toMatch(/\bperform\b|\bdemoralize\b|\bfeint\b|\bgrapple\b/i);
        expect(all).toContain('Risposta Opportuna');
    });

    it('B13: Taumaturgo, riepilogo Esoterica e talenti: «livello massimo», «rango massimo», «/giorno», niente «max level/rank» né «/day»', async () => {
        const c = createEmptyCharacter();
        c.classId = getClassIdByName('Thaumaturge')!;
        c.level = 5;
        c.feats = [
            { featId: 'talisman-esoterica', level: 1, source: 'class' },
            { featId: 'scroll-thaumaturgy', level: 1, source: 'class' },
            { featId: 'scroll-esoterica', level: 4, source: 'class' },
        ] as Character['feats'];
        const texts = await tabTexts(() => <ThaumaturgeModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />, 'button.thaumaturge-tab');
        const all = texts.join('\n');
        expect(all).toMatch(/livello massimo \d/);
        expect(all).not.toMatch(/max level|max rank|\d\/day/);
        expect(all).toMatch(/\d\/giorno/);
        expect(all).toContain('Esoterica del Talismano');
        expect(all).not.toContain('Esoterica Talismano');
    });

    it('QA n240 FL10: Implementi, il grado adept si chiama «Adepto» (come «Adepto dell\'Implemento»), mai «Esperto»', async () => {
        const c = createEmptyCharacter();
        c.classId = getClassIdByName('Thaumaturge')!;
        c.level = 7;
        await act(async () => { root.render(<ThaumaturgeModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} />); });
        const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button.thaumaturge-tab'));
        // le etichette dei gradi stanno nelle schede degli implementi: la prima scheda che le mostra
        for (const tab of tabs) {
            await act(async () => { tab.click(); });
            const badges = Array.from(document.body.querySelectorAll('.tier-badge.adept')).map(b => b.textContent?.trim());
            if (!badges.length) continue;
            expect(new Set(badges)).toEqual(new Set(['Adepto']));
            return;
        }
        throw new Error('nessuna etichetta del grado adept trovata nelle schede');
    });
});
