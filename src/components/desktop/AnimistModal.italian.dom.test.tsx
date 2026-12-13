// @vitest-environment happy-dom
/**
 * AnimistModal in italiano (QA giro I, 11a): nessun nome di abilita' Lore in inglese ("Architecture Lore") e nessuna etichetta «Vessel»
 * a meta' inglese. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { AnimistModal } from './AnimistModal';
import { ANIMIST_APPARITIONS } from '../../utils/animistApparitions';
import { getLoreNameIt } from '../../data/translations';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function animist(): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = 8;
    c.animistApparitions = { boundApparitions: ['crafter-in-the-vault'], primaryApparition: 'crafter-in-the-vault' } as Character['animistApparitions'];
    return c;
}

let container: HTMLDivElement;
let root: Root;

/** Testo di ogni tab del modale, una dopo l'altra (panoramica, apparizioni, pratica, talenti). */
async function textOfAllTabs(character: Character): Promise<string[]> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
            </LanguageProvider>,
        );
    });
    const tabs = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'));
    expect(tabs.length).toBeGreaterThanOrEqual(3);
    const texts: string[] = [];
    for (const tab of tabs) {
        await act(async () => { tab.click(); });
        texts.push(document.body.textContent || '');
    }
    return texts;
}

describe('Lore di tutte le apparizioni in italiano', () => {
    it('nessun «Conoscenza (…)» con il sottotipo inglese originale', () => {
        for (const apparition of ANIMIST_APPARITIONS) {
            for (const skill of apparition.loreSkills) {
                const subtype = skill.replace(/\s*Lore$/i, '');
                const it = getLoreNameIt(skill);
                expect(it, `${apparition.id}: ${skill}`).toMatch(/^Conoscenza \(.+\)$/);
                expect(it, `${apparition.id}: ${skill}`).not.toBe(`Conoscenza (${subtype})`);
            }
        }
    });
});

describe('AnimistModal in italiano: Lore e incantesimo del vaso', () => {
    beforeEach(() => {
        localStorage.setItem('pf2e-language', 'it');
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('pf2e-language');
    });

    it('le abilita\' Lore delle apparizioni sono «Conoscenza (…)», mai «… Lore»', async () => {
        const texts = await textOfAllTabs(animist());
        const all = texts.join('\n');
        expect(all).toContain('Conoscenza (Architettura)');
        expect(all).toContain('Conoscenza (Ingegneria)');
        expect(all).not.toMatch(/Architecture Lore|Engineering Lore/);
    });

    it('l\'etichetta dell\'incantesimo del vaso e\' tutta italiana', async () => {
        const texts = await textOfAllTabs(animist());
        expect(texts.join('\n')).not.toMatch(/Vessel/i);
    });
});
