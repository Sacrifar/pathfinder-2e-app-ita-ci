// @vitest-environment happy-dom
/**
 * QA n264, fuori lista A: «Imposta come Primaria» su un'apparizione scelta ma non salvata non faceva nulla.
 * Se la lista delle apparizioni non ha modifiche in sospeso il clic salva subito (al tavolo la primaria si cambia in gioco,
 * Cerchio degli Spiriti); altrimenti la primaria fa parte della bozza: «Salva» la scrive, «Annulla» la riporta com'era.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { AnimistModal } from './AnimistModal';
import { ANIMIST_APPARITIONS, getVesselSpellNameIt } from '../../utils/animistApparitions';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [A, B, C] = ANIMIST_APPARITIONS;

function animista(bound: string[] = [], primary?: string): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = 8;
    if (bound.length > 0) {
        c.animistApparitions = { boundApparitions: [...bound], primaryApparition: primary } as Character['animistApparitions'];
    }
    return c;
}

let container: HTMLDivElement;
let root: Root;
let updates: Character[];
let chiusure: number;

/** Come la scheda: il personaggio aggiornato torna alla finestra */
function Scheda({ iniziale }: { iniziale: Character }) {
    const [character, setCharacter] = useState(iniziale);
    return (
        <AnimistModal
            isOpen
            onClose={() => { chiusure++; }}
            character={character}
            onCharacterUpdate={c => { updates.push(c); setCharacter(c); }}
        />
    );
}

async function apri(character: Character) {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <Scheda iniziale={character} />
            </LanguageProvider>,
        );
    });
}

const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const tab = (i: number) => click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'))[i]);
const item = (name: string) => Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'))
    .find(el => el.querySelector('.apparition-name')?.textContent?.trim() === name)!;
const primarie = () => Array.from(document.body.querySelectorAll('.apparition-item'))
    .filter(el => el.querySelector('.apparition-primary-badge'))
    .map(el => el.querySelector('.apparition-name')?.textContent?.trim());
const bottone = (testo: string, dentro: ParentNode = document.body) => Array.from(dentro.querySelectorAll<HTMLButtonElement>('button'))
    .find(b => b.textContent?.trim() === testo)!;
const impostaPrimaria = (name: string) => click(bottone('Imposta come Primaria', item(name)));

describe('AnimistModal: «Imposta come Primaria» nella bozza delle apparizioni', () => {
    beforeEach(() => {
        localStorage.setItem('pf2e-language', 'it');
        updates = [];
        chiusure = 0;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('pf2e-language');
    });

    it('A7 invocazioni proprie per tutte e quattro le pratiche', async () => {
        const c = animista([A.id, B.id, C.id], A.id);
        c.animistApparitions!.animisticPractice = 'medium';
        await apri({ ...c, level: 20 });
        await tab(2);
        const names = Array.from(document.body.querySelectorAll('.invocation-tier span'), s => s.textContent);
        expect(new Set(names).size).toBe(12);
    });
    it('A12 Pratica animistica nella panoramica', async () => {
        const c = animista([A.id], A.id);
        c.animistApparitions!.animisticPractice = 'medium';
        await apri(c);
        await tab(2);
        expect(document.body.textContent).not.toContain('Pratica Animica');
    });
    it('A2 cambiare la prima mantiene la seconda anche se era implicita', async () => {
        const c = animista([A.id, B.id, C.id], A.id);
        c.animistApparitions!.animisticPractice = 'medium';
        await apri({ ...c, level: 9 });
        await tab(1);
        await impostaPrimaria(C.nameIt);
        expect(primarie()).toEqual([B.nameIt, C.nameIt]);
    });
    it('A2 Medium sceglie la seconda primaria senza perdere la prima', async () => {
        const c = animista([A.id, B.id, C.id], A.id);
        c.animistApparitions!.animisticPractice = 'medium';
        await apri({ ...c, level: 9 });
        await tab(1);
        expect(primarie()).toHaveLength(2);
        await click(bottone('Imposta come seconda primaria', item(C.nameIt)));
        expect(primarie()).toEqual([A.nameIt, C.nameIt]);
        await tab(0);
        expect(document.body.querySelectorAll('.vessel-name')).toHaveLength(2);
    });

    it('apparizioni mai salvate: il distintivo si sposta subito e «Salva» scrive la primaria scelta', async () => {
        await apri(animista());
        await tab(1);
        await click(item(A.nameIt));
        await click(item(B.nameIt));
        // come farà «Salva»: senza una scelta la primaria è la prima selezionata
        expect(primarie()).toEqual([A.nameIt]);

        await impostaPrimaria(B.nameIt);
        expect(primarie()).toEqual([B.nameIt]);
        expect(item(B.nameIt).classList.contains('primary')).toBe(true);
        expect(updates).toHaveLength(0);
        expect(bottone('Salva').disabled).toBe(false);

        await click(bottone('Salva'));
        const salvato = updates[updates.length - 1];
        expect(salvato.animistApparitions?.boundApparitions).toEqual([A.id, B.id]);
        expect(salvato.animistApparitions?.primaryApparition).toBe(B.id);

        // riaperta, la Panoramica mostra B come primaria con il suo incantesimo del vaso
        act(() => root.unmount());
        root = createRoot(container);
        await apri(salvato);
        expect(document.body.querySelector('.apparition-card.primary .apparition-name')?.textContent?.trim()).toBe(B.nameIt);
        expect(document.body.querySelector('.vessel-spell-card .vessel-name')?.textContent).toBe(getVesselSpellNameIt(B));
    });

    const primariaInPanoramica = () => document.body.querySelector('.apparition-card.primary .apparition-name')?.textContent?.trim();

    it('apparizioni già legate, lista invariata: un clic salva subito e la finestra resta aperta', async () => {
        await apri(animista([A.id, B.id], A.id));
        await tab(1);
        await impostaPrimaria(B.nameIt);
        expect(updates).toHaveLength(1);
        expect(updates[0].animistApparitions?.primaryApparition).toBe(B.id);
        expect(updates[0].animistApparitions?.boundApparitions).toEqual([A.id, B.id]);
        expect(chiusure).toBe(0);
        expect(primarie()).toEqual([B.nameIt]);

        // «Annulla» non torna indietro: è già salvata
        await click(bottone('Annulla'));
        expect(primarie()).toEqual([B.nameIt]);
        await tab(0);
        expect(primariaInPanoramica()).toBe(B.nameIt);
        expect(document.body.querySelector('.vessel-spell-card .vessel-name')?.textContent).toBe(getVesselSpellNameIt(B));
        expect(document.body.querySelector('.apparitions-unsaved')).toBeNull();
    });

    it('apparizione già legata ma lista modificata: il clic resta nella bozza, «Annulla» la scarta', async () => {
        await apri(animista([A.id, B.id], A.id));
        await tab(1);
        await click(item(C.nameIt));
        await impostaPrimaria(B.nameIt);
        expect(primarie()).toEqual([B.nameIt]);
        expect(updates).toHaveLength(0);
        await tab(0);
        expect(primariaInPanoramica()).toBe(A.nameIt);
        expect(document.body.querySelector('.apparitions-unsaved')?.textContent).toContain('Hai modifiche non salvate (3 apparizioni scelte)');

        await tab(1);
        await click(bottone('Annulla'));
        expect(primarie()).toEqual([A.nameIt]);
        expect(updates).toHaveLength(0);
    });

    it('lista rimessa com\'era con la primaria ancora in bozza: la Panoramica avvisa della sola primaria', async () => {
        await apri(animista([A.id, B.id], A.id));
        await tab(1);
        await click(item(C.nameIt));
        await impostaPrimaria(B.nameIt);
        await click(item(C.nameIt));
        expect(primarie()).toEqual([B.nameIt]);
        expect(updates).toHaveLength(0);

        await tab(0);
        expect(primariaInPanoramica()).toBe(A.nameIt);
        const avviso = document.body.querySelector('.apparitions-unsaved')?.textContent ?? '';
        expect(avviso).toContain('Hai modifiche non salvate (nuova apparizione primaria)');
        expect(avviso).not.toContain('per legarle');

        await tab(1);
        await click(bottone('Annulla'));
        expect(primarie()).toEqual([A.nameIt]);
        await tab(0);
        expect(document.body.querySelector('.apparitions-unsaved')).toBeNull();
    });

    it('dati senza primaria salvata: togliere e rimettere la prima spunta non fa comparire avvisi (revisione #621)', async () => {
        await apri(animista([A.id, B.id]));
        await tab(1);
        await click(item(A.nameIt));
        await click(item(A.nameIt));
        await tab(0);
        expect(document.body.querySelector('.apparitions-unsaved')).toBeNull();
        expect(updates).toHaveLength(0);
    });

    it('togliendo la primaria dalla bozza il distintivo passa alla prima rimasta, e «Salva» la scrive', async () => {
        await apri(animista([A.id, B.id, C.id], B.id));
        await tab(1);
        expect(primarie()).toEqual([B.nameIt]);

        await click(item(B.nameIt));
        expect(primarie()).toEqual([A.nameIt]);

        await click(bottone('Salva'));
        const salvato = updates[updates.length - 1];
        expect(salvato.animistApparitions?.boundApparitions).toEqual([A.id, C.id]);
        expect(salvato.animistApparitions?.primaryApparition).toBe(A.id);
    });
});
