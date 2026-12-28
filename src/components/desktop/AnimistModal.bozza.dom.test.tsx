// @vitest-environment happy-dom
/**
 * Fix QA nomi (Animista, Panoramica): la scelta fatta nella scheda Apparizioni è una bozza che diventa «legata» solo con «Salva».
 * Prima la Panoramica diceva «Nessuna apparizione legata» anche dopo aver spuntato le apparizioni (sembrava un bug di conteggio):
 * ora dice che sono scelte ma non ancora legate e cosa fare. Il paragrafo introduttivo ha la frase italiana corretta.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { AnimistModal } from './AnimistModal';
import { ANIMIST_APPARITIONS } from '../../utils/animistApparitions';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function animistSenzaApparizioni(): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = 8;
    return c;
}

let container: HTMLDivElement;
let root: Root;

describe('AnimistModal: Panoramica con apparizioni scelte ma non salvate', () => {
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

    it('senza scelte: «Nessuna apparizione legata»; con due scelte non salvate: dice che vanno salvate', async () => {
        await act(async () => {
            root.render(
                <LanguageProvider>
                    <AnimistModal isOpen onClose={() => undefined} character={animistSenzaApparizioni()} onCharacterUpdate={() => undefined} />
                </LanguageProvider>,
            );
        });
        const tabs = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'));
        const overview = document.body.textContent || '';
        expect(overview).toContain('Nessuna apparizione legata');
        expect(overview).toContain('Ti leghi agli spiriti, manifestando la loro magia distintiva');
        expect(overview).not.toContain('magica distinta');

        await act(async () => { tabs()[1].click(); });
        const items = Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'));
        expect(items.length).toBeGreaterThan(2);
        await act(async () => { items[0].click(); });
        await act(async () => { items[1].click(); });
        await act(async () => { tabs()[0].click(); });
        const text = document.body.textContent || '';
        // la griglia «Apparizioni Legate» mostra solo le salvate (nessuna): la bozza non la riempie
        expect(document.body.querySelectorAll('.apparitions-grid .apparition-card').length).toBe(0);
        expect(text).toContain('Hai modifiche non salvate (2 apparizioni scelte)');
        expect(text).toContain('«Salva»');
        expect(text).toContain('Chiudendo senza salvare la bozza viene scartata');
    });

    it('già legate A e B, poi bozza A e C: la griglia resta A e B, con l\'avviso delle modifiche non salvate', async () => {
        const [a, b, c] = ANIMIST_APPARITIONS;
        const character = animistSenzaApparizioni();
        character.animistApparitions = { boundApparitions: [a.id, b.id], primaryApparition: a.id } as Character['animistApparitions'];
        await act(async () => {
            root.render(
                <LanguageProvider>
                    <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />
                </LanguageProvider>,
            );
        });
        const tabs = () => Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'));
        const gridNames = () => Array.from(document.body.querySelectorAll('.apparitions-grid .apparition-name')).map(n => n.textContent?.trim());
        // senza modifiche: griglia A e B, nessun avviso
        expect(gridNames()).toEqual([a.nameIt, b.nameIt]);
        expect(document.body.textContent).not.toContain('Hai modifiche non salvate');

        await act(async () => { tabs()[1].click(); });
        const items = Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'));
        await act(async () => { items[1].click(); }); // toglie B
        await act(async () => { items[2].click(); }); // aggiunge C
        await act(async () => { tabs()[0].click(); });
        expect(gridNames()).toEqual([a.nameIt, b.nameIt]);
        expect(gridNames()).not.toContain(c.nameIt);
        expect(document.body.textContent).toContain('Hai modifiche non salvate (2 apparizioni scelte)');
    });
});
