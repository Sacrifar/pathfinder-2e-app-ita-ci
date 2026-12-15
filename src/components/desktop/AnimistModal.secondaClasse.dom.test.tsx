// @vitest-environment happy-dom
/**
 * Animista come seconda classe (Classe Doppia): la finestra si apriva ma «Salva» non scriveva nulla, perché i setter guardavano solo `classId`.
 * Ora scrivono come per la classe principale, e la scheda ottiene le Conoscenze delle apparizioni (esperto dall'8°, come per la principale).
 * Restano fuori repertorio delle apparizioni, incantesimo del vaso, punti e slot: l'app non calcola la magia della seconda classe per nessuna classe.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ANIMIST_APPARITIONS } from '../../utils/animistApparitions';
import { AnimistModal } from './AnimistModal';
import { getAvailableClassModals } from './ClassModalHost';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const [A, B] = ANIMIST_APPARITIONS;

function guerrieroAnimista(dualClass = true): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.secondaryClassId = getClassIdByName('Animist')!;
    c.variantRules = { ...c.variantRules, dualClass } as Character['variantRules'];
    c.level = 8;
    return c;
}

const lore = (c: Character, name: string) => c.skills?.find(s => s.name === name)?.proficiency;

let container: HTMLDivElement;
let root: Root;
let updates: Character[];

const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const bottone = (testo: string, dentro: ParentNode = document.body) => Array.from(dentro.querySelectorAll<HTMLButtonElement>('button'))
    .find(b => b.textContent?.trim() === testo)!;
const item = (name: string) => Array.from(document.body.querySelectorAll<HTMLElement>('.apparition-item'))
    .find(el => el.querySelector('.apparition-name')?.textContent?.trim() === name)!;

async function legaDueESalva(character: Character): Promise<Character> {
    await act(async () => {
        root.render(
            <LanguageProvider>
                <AnimistModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={c => { updates.push(c); }} />
            </LanguageProvider>,
        );
    });
    await click(Array.from(document.body.querySelectorAll<HTMLButtonElement>('.animist-tab'))[1]);
    await click(item(A.nameIt));
    await click(item(B.nameIt));
    await click(bottone('Imposta come Primaria', item(B.nameIt)));
    await click(bottone('Salva'));
    return updates[updates.length - 1];
}

describe('AnimistModal: Animista come seconda classe', () => {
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

    it('«Salva» scrive apparizioni e primaria, e la scheda ottiene le Conoscenze delle apparizioni', async () => {
        expect(getAvailableClassModals(guerrieroAnimista()).map(e => e.key)).toContain('animist');
        const salvato = await legaDueESalva(guerrieroAnimista());
        expect(salvato.animistApparitions?.boundApparitions).toEqual([A.id, B.id]);
        expect(salvato.animistApparitions?.primaryApparition).toBe(B.id);

        const scheda = recalculateCharacter(salvato);
        for (const name of [...A.loreSkills, ...B.loreSkills]) expect(lore(scheda, name), name).toBe('expert');
    });

    it('Classe Doppia spenta (la seconda classe resta salvata e la finestra si apre): «Salva» scrive, le Conoscenze non contano', async () => {
        const salvato = await legaDueESalva(guerrieroAnimista(false));
        expect(salvato.animistApparitions?.boundApparitions).toEqual([A.id, B.id]);
        const scheda = recalculateCharacter(salvato);
        for (const name of A.loreSkills) expect(lore(scheda, name), name).toBeUndefined();

        // accesa e poi di nuovo spenta: le Conoscenze compaiono e se ne vanno, le scelte restano
        const accesa = recalculateCharacter({ ...scheda, variantRules: { ...scheda.variantRules!, dualClass: true } });
        expect(lore(accesa, A.loreSkills[0])).toBe('expert');
        const spenta = recalculateCharacter({ ...accesa, variantRules: { ...accesa.variantRules!, dualClass: false } });
        expect(lore(spenta, A.loreSkills[0])).toBeUndefined();
        expect(spenta.animistApparitions?.boundApparitions).toEqual([A.id, B.id]);
    });
});
