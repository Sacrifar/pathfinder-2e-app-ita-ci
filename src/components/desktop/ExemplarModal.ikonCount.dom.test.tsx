// @vitest-environment happy-dom
/**
 * SF2 QA1-E B14: la panoramica dell'Esemplare senza ikon dice quanti ikon scegliere dal livello (3, 4 con Ikon Aggiuntivo), non un «3» fisso.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { ExemplarModal } from './ExemplarModal';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: lang.value,
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
    }),
}));
vi.mock('./PlanChoiceSummary', () => ({ PlanChoiceSummary: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function noIkons(level: number, additional: boolean): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    c.exemplarIkons = { selectedIkons: [], activeIkon: undefined };
    if (additional) c.feats = [{ featId: 'additional-ikon', level: 10, source: 'class' }];
    return c;
}

let container: HTMLDivElement;
let root: Root;

async function textFor(character: Character): Promise<string> {
    await act(async () => {
        root.render(<ExemplarModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} />);
    });
    return document.body.textContent ?? '';
}

describe('ExemplarModal: numero di ikon nell\'invito a sceglierli', () => {
    beforeEach(() => {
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

    it('senza Ikon Aggiuntivo: «i tuoi 3 ikon»', async () => {
        expect(await textFor(noIkons(7, false))).toContain('selezionare i tuoi 3 ikon');
    });

    it('con Ikon Aggiuntivo a L10: «i tuoi 4 ikon»', async () => {
        const text = await textFor(noIkons(10, true));
        expect(text).toContain('selezionare i tuoi 4 ikon');
        expect(text).not.toContain('i tuoi 3 ikon');
    });

    it('in inglese lo stesso numero', async () => {
        lang.value = 'en';
        expect(await textFor(noIkons(10, true))).toContain('select your 4 ikons');
    });
});
