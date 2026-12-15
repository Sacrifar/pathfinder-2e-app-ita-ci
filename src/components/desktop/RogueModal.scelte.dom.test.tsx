// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: le due scelte della finestra del Ladro stanno in utils/rogueChoices.ts. Sulle fixture QA la
 * finestra montata deve offrire le stesse opzioni della funzione e salvare lo stesso personaggio.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { chooseEldritchArchetype, chooseMastermindSkill, getEldritchArchetypeOptions, getMastermindSkillOptions } from '../../utils/rogueChoices';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RogueModal } from './RogueModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (file: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))),
    ...extra,
});

const CASI: Array<[string, () => Character, { mente: boolean; mistico: boolean }]> = [
    ['QFA-06 Truffatore Mistico', () => fixture('QFA-06-ladro-eldritch-trickster-L10'), { mente: false, mistico: true }],
    ['QLV-18 Truffatore Mistico', () => fixture('QLV-18-ladro-magical-trickster-L3'), { mente: false, mistico: true }],
    ['Q29 Rissoso', () => fixture('Q29-ladro-rissoso-L5'), { mente: false, mistico: false }],
    ['Q06 reso Mente', () => fixture('Q06-ladro-presa-L16', { classSpecializationId: 'racket_mastermind' }), { mente: true, mistico: false }],
];

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; });

/** Monta la finestra sulla linguetta del racket e restituisce le tendine (con la prima opzione «nessuna») */
const tendine = async (character: Character, onUpdate: (c: Character) => void = () => { /* nulla */ }) => {
    await act(async () => {
        root.render(<LanguageProvider><RogueModal isOpen onClose={() => { /* nulla */ }} character={character} onCharacterUpdate={onUpdate} /></LanguageProvider>);
    });
    const linguetta = document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[1];
    await act(async () => { linguetta.click(); });
    expect(document.querySelector('.racket-tab')).toBeTruthy();
    return [...document.querySelectorAll<HTMLSelectElement>('.racket-tab select')];
};
const opzioni = (select: HTMLSelectElement) => [...select.options].map(o => o.value).filter(Boolean);
const scegli = async (select: HTMLSelectElement, value: string) => {
    select.value = value;
    await act(async () => { select.dispatchEvent(new Event('change', { bubbles: true })); });
};

describe('RogueModal e utils/rogueChoices: stesse opzioni e stesso risultato', () => {
    it.each(CASI)('%s', async (_nome, crea, attese) => {
        const character = crea();
        const mente = getMastermindSkillOptions(character);
        const mistico = getEldritchArchetypeOptions(character).map(a => a.id);
        expect(mente.length > 0).toBe(attese.mente);
        expect(mistico.length > 0).toBe(attese.mistico);

        let salvato: Character | undefined;
        const selects = await tendine(character, c => { salvato = c; });
        expect(selects.map(opzioni)).toEqual([mente, mistico].filter(o => o.length > 0));

        if (attese.mente) {
            for (const value of [...mente, '']) {
                await scegli(selects[0], value);
                expect(salvato).toEqual(chooseMastermindSkill(character, value));
                expect(salvato!.mastermindSkill).toBe(value || undefined);
            }
        }
        if (attese.mistico) {
            for (const value of [...mistico, '']) {
                await scegli(selects[0], value);
                expect(salvato).toEqual(chooseEldritchArchetype(character, value));
                expect(salvato!.eldritchTricksterArchetype).toBe(value || undefined);
            }
        }
    });

    it('le trasformazioni non modificano il personaggio di partenza', () => {
        const character = fixture('QFA-06-ladro-eldritch-trickster-L10');
        const prima = JSON.stringify(character);
        chooseEldritchArchetype(character, 'bard');
        chooseMastermindSkill(character, 'arcana');
        expect(JSON.stringify(character)).toBe(prima);
    });
});
