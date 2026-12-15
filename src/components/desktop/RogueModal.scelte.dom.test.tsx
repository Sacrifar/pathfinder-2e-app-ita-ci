// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: le due scelte della finestra del Ladro, sulle fixture QA. Opzioni scritte qui e salvataggio
 * scritto come lo faceva la finestra di prima dell'estrazione in utils/rogueChoices.ts (ricalcolo del personaggio col campo
 * cambiato, commit 215829230): il test guarda solo la finestra e non importa i moduli nuovi.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RogueModal } from './RogueModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (file: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))),
    ...extra,
});

const ABILITA_MENTE = ['arcana', 'nature', 'occultism', 'religion'];
const ARCHETIPI = ['animist', 'bard', 'cleric', 'druid', 'magus', 'oracle', 'psychic', 'sorcerer', 'summoner', 'witch', 'wizard'];

type Caso = [string, () => Character, 'mastermindSkill' | 'eldritchTricksterArchetype' | null, string[]];
const CASI: Caso[] = [
    ['QFA-06 Truffatore Mistico', () => fixture('QFA-06-ladro-eldritch-trickster-L10'), 'eldritchTricksterArchetype', ARCHETIPI],
    ['QLV-18 Truffatore Mistico', () => fixture('QLV-18-ladro-magical-trickster-L3'), 'eldritchTricksterArchetype', ARCHETIPI],
    ['Q29 Rissoso', () => fixture('Q29-ladro-rissoso-L5'), null, []],
    ['Q06 reso Mente', () => fixture('Q06-ladro-presa-L16', { classSpecializationId: 'racket_mastermind' }), 'mastermindSkill', ABILITA_MENTE],
];

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; });

/** Monta la finestra sulla linguetta del racket e restituisce le tendine */
const tendine = async (character: Character, onUpdate: (c: Character) => void) => {
    await act(async () => {
        root.render(<LanguageProvider><RogueModal isOpen onClose={() => { /* nulla */ }} character={character} onCharacterUpdate={onUpdate} /></LanguageProvider>);
    });
    const linguetta = document.querySelectorAll<HTMLButtonElement>('.rogue-tab')[1];
    await act(async () => { linguetta.click(); });
    expect(document.querySelector('.racket-tab')).toBeTruthy();
    return [...document.querySelectorAll<HTMLSelectElement>('.racket-tab select')];
};
const scegli = async (select: HTMLSelectElement, value: string) => {
    select.value = value;
    await act(async () => { select.dispatchEvent(new Event('change', { bubbles: true })); });
};

describe('RogueModal: stesse opzioni e stesso salvataggio di prima dell\'estrazione', () => {
    it.each(CASI)('%s', async (_nome, crea, campo, attese) => {
        const character = crea();
        let salvato: Character | undefined;
        const selects = await tendine(character, c => { salvato = c; });
        // la prima voce di ogni tendina è «nessuna», col valore vuoto
        expect(selects.map(s => [...s.options].map(o => o.value))).toEqual(campo ? [['', ...attese]] : []);
        if (!campo) return;
        for (const value of [...attese, '']) {
            await scegli(selects[0], value);
            expect(salvato![campo]).toBe(value || undefined);
            expect(salvato).toEqual(recalculateCharacter({ ...character, [campo]: value || undefined }));
        }
    });
});
