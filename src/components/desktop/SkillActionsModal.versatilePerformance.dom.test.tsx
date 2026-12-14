// @vitest-environment happy-dom
/**
 * QA n242 FL1: con Versatile Performance le azioni Fare Buona Impressione, Demoralizzare e Impersonare compaiono anche «tramite
 * Intrattenere», accanto all'azione base (che è senza addestramento e c'è sempre), con i due modificatori a confronto. Prima la
 * variante si aggiungeva solo se l'azione base mancava, cioè mai.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { SkillActionsModal } from './SkillActionsModal';
import { versatilePerformanceActionsFor } from '../../utils/versatilePerformance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function bard(withFeat: boolean): Character {
    const c = createEmptyCharacter();
    c.level = 5;
    c.skills = [{ name: 'Performance', ability: 'cha', proficiency: 'expert' }];
    c.feats = withFeat ? [{ featId: 'versatile-performance', level: 1, source: 'class', slotType: 'class' }] : [];
    return c;
}

const MODS = { performance: 12, diplomacy: 3, intimidation: 3, deception: 1 };

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

async function openModal(skillName: string, character: Character): Promise<{ titles: string[]; text: string }> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <SkillActionsModal isOpen onClose={() => undefined} skillName={skillName} characterProficiency="untrained" character={character} skillModifiers={MODS} />
            </LanguageProvider>,
        );
    });
    const titles = Array.from(document.body.querySelectorAll('.action-title')).map(e => (e.textContent ?? '').replace(/\s*\(/, ' (').replace(/\s+/g, ' ').trim()); // lo stacco prima di «(tramite…» è un margine
    return { titles, text: document.body.textContent ?? '' };
}

describe('Versatile Performance nelle azioni di abilità (QA n242 FL1)', () => {
    it('le varianti seguono il testo del talento', () => {
        expect(versatilePerformanceActionsFor('Diplomacy')).toEqual([{ action: 'Make an Impression', originalSkill: 'Diplomacy' }]);
        expect(versatilePerformanceActionsFor('intimidation')).toEqual([{ action: 'Demoralize', originalSkill: 'Intimidation' }]);
        expect(versatilePerformanceActionsFor('Deception')).toEqual([{ action: 'Impersonate', originalSkill: 'Deception' }]);
        expect(versatilePerformanceActionsFor('Performance').map(v => v.action)).toEqual(['Make an Impression', 'Demoralize', 'Impersonate']);
        expect(versatilePerformanceActionsFor('Athletics')).toEqual([]);
    });

    it('Diplomazia: Fare Buona Impressione due volte, la seconda «tramite Intrattenere» con i modificatori', async () => {
        const { titles, text } = await openModal('Diplomacy', bard(true));
        const impression = titles.filter(t => t.startsWith('Fare Buona Impressione'));
        expect(impression).toEqual(['Fare Buona Impressione', 'Fare Buona Impressione (tramite Intrattenere)']);
        expect(text).toContain('Usando Intrattenere (+12) al posto di Diplomazia (+3)');
    });

    it('Intimidire e Inganno: Demoralizzare e Impersonare con la variante', async () => {
        const intimidation = await openModal('Intimidation', bard(true));
        expect(intimidation.titles, intimidation.titles.join(' | ')).toContain('Demoralizzare (tramite Intrattenere)');
        const deception = await openModal('Deception', bard(true));
        expect(deception.titles).toContain('Impersonare (tramite Intrattenere)');
        expect(deception.text).toContain('Usando Intrattenere (+12) al posto di Inganno (+1)');
    });

    it('Intrattenere: le tre azioni sociali compaiono tra quelle di Intrattenere', async () => {
        const { titles } = await openModal('Performance', bard(true));
        expect(titles).toEqual(expect.arrayContaining([
            'Fare Buona Impressione (tramite Intrattenere)',
            'Demoralizzare (tramite Intrattenere)',
            'Impersonare (tramite Intrattenere)',
        ]));
    });

    it('senza il talento nessuna variante', async () => {
        const { titles } = await openModal('Diplomacy', bard(false));
        expect(titles.some(t => t.includes('tramite Intrattenere'))).toBe(false);
        expect(titles).toContain('Fare Buona Impressione');
    });
});
