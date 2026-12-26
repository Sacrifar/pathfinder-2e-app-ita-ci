// @vitest-environment happy-dom
/**
 * AnimistModal, tab Pratica: la sezione «Guida Eterna» appare solo con il talento effettivo (builder: preso a un livello sopra
 * quello attuale = nessun effetto, la voce resta; con Archetipo Gratuito spento una voce in slot d'archetipo e' inattiva).
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { AnimistModal } from './AnimistModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ETERNAL_GUIDE_ID = '7VTVnJFV6btUiG3b';

function animist(level: number, featLevel: number, slotType: 'class' | 'archetype' = 'class', freeArchetype = false): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = level;
    c.variantRules = { ...c.variantRules, freeArchetype };
    c.feats = [{ featId: ETERNAL_GUIDE_ID, level: featLevel, source: 'class', slotType }];
    return c;
}

let container: HTMLDivElement;
let root: Root;

async function renderPractice(character: Character): Promise<void> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
            </LanguageProvider>,
        );
    });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'));
    expect(tabs.length).toBeGreaterThanOrEqual(3);
    await act(async () => { tabs[2].click(); }); // overview, apparitions, practice, feats
}

const eternalGuide = () => document.body.querySelector('.eternal-guide-section');

describe('AnimistModal: Guida Eterna segue i talenti effettivi', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it('PG L20 con Guida Eterna presa a L20 → sezione visibile', async () => {
        await renderPractice(animist(20, 20));
        expect(eternalGuide()).not.toBeNull();
    });

    it('PG L18 con la voce presa a L20 → nessuna sezione (la voce resta in feats)', async () => {
        const c = animist(18, 20);
        await renderPractice(c);
        expect(eternalGuide()).toBeNull();
        expect(c.feats).toHaveLength(1);
    });

    it('voce in slot d\'archetipo: nascosta con Archetipo Gratuito spento, visibile da acceso', async () => {
        await renderPractice(animist(20, 20, 'archetype', false));
        expect(eternalGuide()).toBeNull();
    });
    it('voce in slot d\'archetipo con Archetipo Gratuito acceso → visibile', async () => {
        await renderPractice(animist(20, 20, 'archetype', true));
        expect(eternalGuide()).not.toBeNull();
    });
});
