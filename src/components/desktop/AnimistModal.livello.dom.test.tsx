// @vitest-environment happy-dom
/**
 * Invariante del builder (AGENTS.md: le scelte non si cancellano per il livello). «Salva» a livello abbassato tagliava le apparizioni oltre il
 * tetto (2 fino al 6°, 3 dal 7°, 4 dal 15°) e con loro primaria e famiglio, che risalendo non tornavano. Ora restano salvate: al livello
 * corrente valgono le prime fino al tetto, le altre aspettano.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ANIMIST_APPARITIONS, getVesselSpellNameIt } from '../../utils/animistApparitions';
import { getApparitionRepertoire } from '../../utils/animistApparitionCasting';
import { AnimistModal } from './AnimistModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [A, B, C, D, E] = ANIMIST_APPARITIONS;

/** 16° livello, quattro apparizioni, primaria l'ultima e famiglio la terza */
function animista(level = 16): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Animist')!;
    c.level = level;
    c.feats = [{ featId: 'spirit-familiar-animist', level: 1, source: 'class', slotType: 'class' }] as Character['feats'];
    c.animistApparitions = {
        boundApparitions: [A.id, B.id, C.id, D.id], primaryApparition: D.id,
        spiritFamiliar: { apparitionId: C.id, active: true, abilities: [] },
    };
    return c;
}

const alLivello = (c: Character, level: number) => recalculateCharacter({ ...c, level });
const lore = (c: Character, name: string) => c.skills?.find(s => s.name === name)?.proficiency;
const soloDi = (a: typeof A, altre: Array<typeof A>) => a.loreSkills.find(name => !altre.some(x => x.loreSkills.includes(name)))!;

let container: HTMLDivElement;
let root: Root;
let updates: Character[];

function Scheda({ iniziale }: { iniziale: Character }) {
    const [character, setCharacter] = useState(iniziale);
    return <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={c => { updates.push(c); setCharacter(c); }} />;
}

async function apri(character: Character) {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><Scheda iniziale={character} /></LanguageProvider>); });
}

const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const tab = (i: number) => click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'))[i]);
const item = (name: string) => Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'))
    .find(el => el.querySelector('.apparition-name')?.textContent?.trim() === name)!;
const salva = () => click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(b => b.textContent?.trim() === 'Salva')!);
const legate = () => Array.from(document.body.querySelectorAll('.apparitions-grid .apparition-name')).map(n => n.textContent?.trim());
const spuntate = () => Array.from(document.body.querySelectorAll('.apparition-item.selected .apparition-name')).map(n => n.textContent?.trim());
const primaria = () => document.body.querySelector('.apparition-card.primary .apparition-name')?.textContent?.trim();
const vaso = () => document.body.querySelector('.vessel-spell-card .vessel-name')?.textContent;
const menu = () => document.body.querySelector<HTMLSelectElement>('.familiar-selection select')!;
const ultimo = () => updates[updates.length - 1];

describe('AnimistModal: abbassare il livello non cancella le apparizioni', () => {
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

    it('livello giù, «Salva», livello su: apparizioni, primaria e famiglio tornano', async () => {
        const giu = alLivello(animista(), 2);
        // al 2° contano solo le prime due: Conoscenze e repertorio delle altre aspettano
        expect(lore(giu, soloDi(C, [A, B]))).toBeUndefined();
        expect(getApparitionRepertoire(giu)).toEqual(getApparitionRepertoire({ ...giu, animistApparitions: { boundApparitions: [A.id, B.id] } }));

        await apri(giu);
        expect(legate()).toEqual([A.nameIt, B.nameIt]);
        expect(primaria()).toBe(A.nameIt);
        expect(vaso()).toBe(getVesselSpellNameIt(A));
        expect(document.body.querySelector('.familiar-overview')).toBeNull();
        expect(document.body.querySelector('.apparitions-unsaved')).toBeNull();
        await tab(2);
        expect(Array.from(menu().options).map(o => o.textContent)).toEqual(['Nessuno', A.nameIt, B.nameIt]);
        expect(menu().value).toBe('');
        await tab(1);
        expect(spuntate()).toEqual([A.nameIt, B.nameIt]);
        expect(document.body.querySelector('.apparitions-counter')?.textContent).toContain('2 / 2');
        await salva();
        expect(ultimo().animistApparitions?.boundApparitions).toEqual([A.id, B.id, C.id, D.id]);
        expect(ultimo().animistApparitions?.primaryApparition).toBe(D.id);
        expect(ultimo().animistApparitions?.spiritFamiliar?.apparitionId).toBe(C.id);

        const su = alLivello(ultimo(), 16);
        expect(lore(su, soloDi(C, [A, B]))).toBe('master');
        await apri(su);
        expect(legate()).toEqual([A.nameIt, B.nameIt, C.nameIt, D.nameIt]);
        expect(primaria()).toBe(D.nameIt);
        expect(vaso()).toBe(getVesselSpellNameIt(D));
        await tab(2);
        expect(menu().value).toBe(C.id);
    });

    it('cambiare un\'apparizione a livello basso sostituisce solo quella', async () => {
        await apri(alLivello(animista(), 2));
        await tab(1);
        await click(item(B.nameIt));
        await click(item(E.nameIt));
        await salva();
        expect(ultimo().animistApparitions?.boundApparitions).toEqual([A.id, E.id, C.id, D.id]);
        expect(ultimo().animistApparitions?.primaryApparition).toBe(D.id);
        await apri(alLivello(ultimo(), 16));
        expect(legate()).toEqual([A.nameIt, E.nameIt, C.nameIt, D.nameIt]);
    });

    it('lasciare un posto vuoto a livello basso non fa scendere un\'apparizione parcheggiata', async () => {
        await apri(alLivello(animista(), 2));
        await tab(1);
        await click(item(B.nameIt));
        await salva();
        await apri(alLivello(ultimo(), 2));
        expect(legate()).toEqual([A.nameIt]);
        await apri(alLivello(ultimo(), 16));
        expect(legate()).toEqual([A.nameIt, C.nameIt, D.nameIt]);
        expect(primaria()).toBe(D.nameIt);
    });

    it('scegliere un\'altra primaria a livello basso la sostituisce davvero', async () => {
        await apri(alLivello(animista(), 2));
        await tab(1);
        await click(Array.from(item(B.nameIt).querySelectorAll<HTMLButtonElement>('button'))[0]);
        expect(ultimo().animistApparitions?.primaryApparition).toBe(B.id);
        expect(ultimo().animistApparitions?.boundApparitions).toEqual([A.id, B.id, C.id, D.id]);
        await apri(alLivello(ultimo(), 16));
        expect(primaria()).toBe(B.nameIt);
    });
});
