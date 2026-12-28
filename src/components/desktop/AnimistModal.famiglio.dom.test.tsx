// @vitest-environment happy-dom
/**
 * Menu «Apparizione come Famiglio» (scheda Pratica, che salva subito): elencava le apparizioni in bozza, ma `setSpiritFamiliar` accetta solo
 * quelle legate, quindi sceglierne una non salvata azzerava il famiglio. Ora elenca le legate. Se «Salva» slega l'apparizione del famiglio,
 * il famiglio si toglie (può manifestarsi solo un'apparizione legata).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { ANIMIST_APPARITIONS } from '../../utils/animistApparitions';
import { AnimistModal } from './AnimistModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [A, B, C] = ANIMIST_APPARITIONS;

function sciamano(familiar: string): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = 8;
    c.feats = [{ featId: 'spirit-familiar-animist', level: 1, source: 'class', slotType: 'class' }] as Character['feats'];
    c.animistApparitions = {
        boundApparitions: [A.id, B.id], primaryApparition: A.id,
        spiritFamiliar: { apparitionId: familiar, active: true, abilities: [] },
    };
    return c;
}

let container: HTMLDivElement;
let root: Root;
let updates: Character[];

function Scheda({ iniziale }: { iniziale: Character }) {
    const [character, setCharacter] = useState(iniziale);
    return <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={c => { updates.push(c); setCharacter(c); }} />;
}

async function apri(character: Character) {
    await act(async () => { root.render(<LanguageProvider><Scheda iniziale={character} /></LanguageProvider>); });
}

const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const tab = (i: number) => click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'))[i]);
const item = (name: string) => Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'))
    .find(el => el.querySelector('.apparition-name')?.textContent?.trim() === name)!;
const menu = () => document.body.querySelector<HTMLSelectElement>('.familiar-selection select')!;
const voci = () => Array.from(menu().options).map(o => o.textContent);

describe('AnimistModal: famiglio spirituale e apparizioni legate', () => {
    beforeEach(() => {
        localStorage.setItem('pf2e-language', 'it');
        updates = [];
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('pf2e-language');
    });

    it('il menu elenca le apparizioni legate, non la bozza', async () => {
        await apri(sciamano(B.id));
        await tab(1);
        await click(item(B.nameIt)); // tolta nella bozza
        await click(item(C.nameIt)); // aggiunta nella bozza
        await tab(2);
        expect(voci()).toEqual(['Nessuno', A.nameIt, B.nameIt]);
        expect(menu().value).toBe(B.id);
        expect(updates).toHaveLength(0);
    });

    it('«Salva» che slega l\'apparizione del famiglio toglie il famiglio; se resta legata, rimane', async () => {
        await apri(sciamano(B.id));
        await tab(1);
        await click(item(C.nameIt));
        await click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent?.trim() === 'Salva')!);
        expect(updates[updates.length - 1].animistApparitions?.spiritFamiliar?.apparitionId).toBe(B.id);

        await click(item(B.nameIt));
        await click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent?.trim() === 'Salva')!);
        expect(updates[updates.length - 1].animistApparitions?.spiritFamiliar).toBeUndefined();
        await tab(2);
        expect(menu().value).toBe('');
        await tab(0);
        expect(document.body.querySelector('.familiar-overview')).toBeNull();
    });
});
