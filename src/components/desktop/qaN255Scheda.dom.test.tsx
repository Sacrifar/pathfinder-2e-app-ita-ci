// @vitest-environment happy-dom
/** QA n255: nomi italiani delle Menti Coscienti dello Psichico; «Abilità: Non scelta» nella finestra Archetipo Taumaturgo. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../../data/classSpecializations';
import { PlanChoiceSummary } from './PlanChoiceSummary';

vi.mock('../../hooks/useLanguage', async () => {
    const { it: dict } = await import('../../i18n/it');
    const t = (k: string) => (dict as Record<string, string>)[k] ?? k;
    const getName = (e: { name: string; nameIt?: string }) => e.nameIt || e.name;
    return { useLanguage: () => ({ t, language: 'it' }), useLocalizedName: () => getName };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });

describe('QA n255', () => {
    it('Mente Cosciente: ogni opzione ha il nome italiano', () => {
        const minds = CLASS_SPECIALIZATIONS_BY_NAME.Psychic.flatMap(type => type.options);
        expect(minds.map(m => m.nameIt)).toEqual([
            "L'Afferrare a Distanza", "L'Occhio Infinito", "L'Onda Oscillante", 'Il Sussurro Silenzioso', 'Il Sogno Tangibile', 'Il Passo Disancorato',
        ]);
    });

    it('Dedizione del Taumaturgo senza scelte: «Abilità: Non scelta», «Implemento: Non scelto»', async () => {
        const character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
            feats: [{ featId: 'thaumaturge-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }],
        };
        const host = document.body.appendChild(document.createElement('div'));
        const root = createRoot(host);
        await act(async () => { root.render(<PlanChoiceSummary character={character} featSlugs={['thaumaturge-dedication']} />); });
        const rows = [...host.querySelectorAll('p')].map(p => p.textContent);
        expect(rows).toContain('Abilità: Non scelta');
        expect(rows).toContain('Implemento: Non scelto');
        await act(async () => { root.unmount(); });
    });
});
