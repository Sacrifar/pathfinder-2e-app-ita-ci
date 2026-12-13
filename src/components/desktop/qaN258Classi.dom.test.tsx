// @vitest-environment happy-dom
/** QA n258: «Stile: Non scelto» nell'Archetipo Spadaccino; capoversi delle menti coscienti a schermo. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../../data/classSpecializationDescriptionsIt';
import { PlanChoiceSummary } from './PlanChoiceSummary';
import { SwashbucklerArchetypeModal } from './SwashbucklerArchetypeModal';
import { archetypeGainPanache } from '../../utils/swashbucklerArchetype';
import { SwashbucklerModal } from './SwashbucklerModal';
import { gainPanache } from '../../utils/swashbucklerPanache';
import { RichDescription } from '../common/RichDescription';

vi.mock('../../hooks/useLanguage', async () => {
    const { it: dict } = await import('../../i18n/it');
    const t = (k: string) => (dict as Record<string, string>)[k] ?? k;
    const getName = (e: { name: string; nameIt?: string }) => e.nameIt || e.name;
    return {
        useLanguage: () => ({ t, language: 'it' }), useLocalizedName: () => getName,
        useLocalizedFeatName: () => (n: string) => n, useLocalizedDescription: () => () => '', capitalizeFirst: (s: string) => s,
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; });

async function render(node: React.ReactNode) {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await act(async () => { root.render(node); });
    return host;
}

describe('QA n258 a schermo', () => {
    it('Dedizione dello Spadaccino senza scelte: «Stile: Non scelto»', async () => {
        const character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
            feats: [{ featId: 'swashbuckler-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }],
        };
        const host = await render(<PlanChoiceSummary character={character} featSlugs={['swashbuckler-dedication']} />);
        expect([...host.querySelectorAll('p')].map(p => p.textContent)).toContain('Stile: Non scelto');
    });

    it('Archetipo: «Ottieni Panache» resta attivo col Panache a tempo e lo rende pieno', async () => {
        const base = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
            feats: [{ featId: 'swashbuckler-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }],
        };
        for (const [duration, disabled] of [['end-of-next-turn', false], ['encounter', true]] as const) {
            const update = vi.fn();
            const character = archetypeGainPanache(base, 'manual', duration);
            await render(<SwashbucklerArchetypeModal isOpen onClose={() => {}} character={character} onCharacterUpdate={update} />);
            const button = (text: string) => [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === text)!;
            await act(async () => { button('Panache').click(); });
            expect(button('Ottieni Panache').disabled).toBe(disabled);
            if (!disabled) {
                await act(async () => { button('Ottieni Panache').click(); });
                expect(update.mock.calls[0][0].swashbucklerPanache.turnsRemaining).toBeUndefined();
            }
            document.body.innerHTML = '';
        }
    });

    it('Archetipo (QA n259): col Panache dato a mano nessuna «Fonte: manual»', async () => {
        const base = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2,
            feats: [{ featId: 'swashbuckler-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }],
        };
        await render(<SwashbucklerArchetypeModal isOpen onClose={() => {}} character={archetypeGainPanache(base, 'manual')} onCharacterUpdate={() => {}} />);
        const tab = [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Panache')!;
        await act(async () => { tab.click(); });
        expect(document.body.textContent).toContain('Hai Panache');
        expect(document.body.textContent).not.toMatch(/manual|Fonte:/);
    });

    it('Spadaccino di classe (revisione #600): la fonte «manual» non si mostra, le azioni vere sì', async () => {
        const base = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 1 };
        for (const [source, shown] of [['manual', null], ['tumble-through', 'Fonte: Rotolare Attraverso']] as const) {
            const character = { ...base, ...gainPanache(base, source) };
            await render(<SwashbucklerModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} />);
            const tab = [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Panache'))!;
            await act(async () => { tab.click(); });
            expect(document.body.textContent).toContain('Hai Panache');
            if (shown) expect(document.body.textContent).toContain(shown);
            else expect(document.body.textContent).not.toMatch(/Fonte|Manual/);
            document.body.innerHTML = '';
        }
    });

    it('Onda Oscillante: più capoversi', async () => {
        const host = await render(<RichDescription html={FOUNDRY_SPEC_DESCRIPTIONS_IT['Psychic/The Oscillating Wave']} language="it" />);
        const paragraphs = [...host.querySelectorAll('.rich-description-p')].map(p => p.textContent ?? '');
        expect(paragraphs.length).toBeGreaterThanOrEqual(6);
        expect(paragraphs.some(p => p.startsWith('Mutamento Mentale'))).toBe(true);
    });
});
