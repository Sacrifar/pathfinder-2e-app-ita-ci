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
import { activateBattleForm } from '../../utils/battleFormState';
import { getActionNotice, _resetActionNoticeForTests } from '../../utils/actionNotice';
import { getBattleFormFamilyOptions } from '../../utils/battleFormTab';
import { talento } from '../../pages/personaggioTestUtils';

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
        _resetActionNoticeForTests();
        act(() => root.unmount());
        container.remove();
        localStorage.removeItem('pf2e-language');
    });

    it('cambio simultaneo di primaria e di un’altra apparizione: la Fenice resta finché è legato il Cacciatore', async () => {
        const forest = ANIMIST_APPARITIONS.find(a => a.id === 'stalker-in-darkened-boughs')!;
        const ocean = ANIMIST_APPARITIONS.find(a => a.id === 'lurker-in-devouring-dark')!;
        const next = ANIMIST_APPARITIONS.find(a => a !== forest && a !== ocean)!;
        const c = recalculateCharacter({ ...animista(), feats: [talento('Monstrous Inclinations', 16)],
            animistApparitions: { boundApparitions: [forest.id, ocean.id], primaryApparition: forest.id } });
        const def = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Darkened Forest Form')!.forms.find(f => f.name === 'Monstrosity Form')!;
        const on = activateBattleForm(c, { formId: def.id, rank: 8, choices: { 'monstrosity-form': 'phoenix' } });
        await apri(on);
        await tab(1);
        await click(item(ocean.nameIt));
        await click(item(next.nameIt));
        await click(item(next.nameIt).querySelector<HTMLElement>('.set-primary-btn')!);
        await salva();
        expect(ultimo().animistApparitions?.primaryApparition).toBe(next.id);
        expect.soft(ultimo().battleForm).toEqual(on.battleForm);
        expect.soft(ultimo().hitPoints.temporary).toBe(20);
        expect.soft(getActionNotice()).toBeNull();
        await apri(recalculateCharacter(ultimo()));
        await tab(1);
        await click(item(forest.nameIt));
        await salva();
        expect(ultimo().battleForm).toBeUndefined();
        expect(getActionNotice()?.message).toContain('Forma da battaglia terminata');
    });

    it('salvare senza il Cacciatore termina la Fenice e i suoi PF temporanei', async () => {
        const forest = ANIMIST_APPARITIONS.find(a => a.id === 'stalker-in-darkened-boughs')!;
        const ocean = ANIMIST_APPARITIONS.find(a => a.id === 'lurker-in-devouring-dark')!;
        const c = recalculateCharacter({ ...animista(), feats: [talento('Monstrous Inclinations', 16)],
            animistApparitions: { boundApparitions: [forest.id], primaryApparition: forest.id } });
        const def = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Darkened Forest Form')!.forms.find(f => f.name === 'Monstrosity Form')!;
        const on = activateBattleForm(c, { formId: def.id, rank: 8, choices: { 'monstrosity-form': 'phoenix' } });
        expect(on.hitPoints.temporary).toBe(20);
        await apri(on);
        await tab(1);
        await click(item(forest.nameIt));
        await click(item(ocean.nameIt));
        expect(updates).toHaveLength(0);
        await salva();
        expect(ultimo().battleForm).toBeUndefined();
        expect(ultimo().hitPoints.temporary ?? 0).toBe(0);
        expect(getActionNotice()?.message).toBe('Forma da battaglia terminata. Non sei più in sintonia con la sua apparizione.');
    });

    it('la Fenice del repertorio di Monstrous Inclinations resta con la seconda apparizione', async () => {
        const forest = ANIMIST_APPARITIONS.find(a => a.id === 'stalker-in-darkened-boughs')!;
        const ocean = ANIMIST_APPARITIONS.find(a => a.id === 'lurker-in-devouring-dark')!;
        const c = recalculateCharacter({ ...animista(), feats: [talento('Monstrous Inclinations', 16)],
            animistApparitions: { boundApparitions: [forest.id, ocean.id], primaryApparition: forest.id } });
        const def = getBattleFormFamilyOptions(c).families.find(f => f.family === 'Monstrosity Form')!.forms[0];
        const on = activateBattleForm(c, { formId: def.id, rank: 8, choices: { 'monstrosity-form': 'phoenix' } });
        expect(on.battleForm).toBeDefined();
        await apri(on);
        await tab(1);
        await click(item(forest.nameIt));
        await salva();
        expect(ultimo().battleForm).toEqual(on.battleForm);
        expect(ultimo().hitPoints.temporary).toBe(on.hitPoints.temporary);
        expect(getActionNotice()).toBeNull();
    });

    it('livello giù, «Salva», livello su: apparizioni, primaria e famiglio tornano', async () => {
        const giu = alLivello(animista(), 2);
        // al 2° contano solo le prime due: Sapienze e repertorio delle altre aspettano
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
