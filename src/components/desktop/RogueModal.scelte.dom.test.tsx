// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: le due scelte della finestra del Ladro, sulle fixture QA. Opzioni scritte qui e salvataggio
 * verificato dopo ogni cambio col personaggio aggiornato. Le due fixture del Truffatore hanno
 * Intelligenza e Destrezza almeno +2 al primo livello, Saggezza e Carisma +0.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RogueModal } from './RogueModal';

const prima = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');

const fixture = (file: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))),
    ...extra,
});

const ABILITA_MENTE = ['arcana', 'nature', 'occultism', 'religion'];
const ARCHETIPI = ['magus', 'necromancer', 'psychic', 'witch', 'wizard'];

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
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    expect(Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT')).toBe(prima);
});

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

describe('RogueModal: opzioni e salvataggi successivi', () => {
    it('senza più attributi a +2 il Truffatore può ancora togliere il Mago salvato', async () => {
        const c = fixture('QLV-18-ladro-magical-trickster-L3');
        let current = recalculateCharacter({ ...c,
            abilityBoosts: { ...c.abilityBoosts, free: ['dex', 'str', 'con', 'wis'] } });
        expect(Math.max(current.abilityScores.int, current.abilityScores.wis, current.abilityScores.cha)).toBeLessThan(14);
        expect(current.feats.some(f => f.grantedBy === 'eldritch-trickster' && f.featId === 'wizard-dedication')).toBe(true);
        const [select] = await tendine(current, next => { current = next; });
        expect(select).toBeDefined();
        expect(select.value).toBe('wizard');
        expect([...select.options].map(o => o.value)).toEqual(['', 'wizard']);
        await scegli(select, '');
        expect(current.eldritchTricksterArchetype).toBeUndefined();
        expect(current.feats.some(f => f.grantedBy === 'eldritch-trickster')).toBe(false);
        expect(await tendine(current, vi.fn())).toHaveLength(0);
    });

    it('da Bardo a Mago poi nessuno rimane solo la Dedizione concessa dalla scelta corrente', async () => {
        const c = fixture('QLV-18-ladro-magical-trickster-L3');
        let current = recalculateCharacter({ ...c, eldritchTricksterArchetype: undefined,
            abilityBoosts: { ...c.abilityBoosts, ancestry: ['dex', 'cha'], free: ['dex', 'cha', 'con', 'int'] } });
        for (const id of ['bard', 'wizard', '']) {
            const [select] = await tendine(current, next => { current = next; });
            expect(select.value).toBe(current.eldritchTricksterArchetype ?? '');
            await scegli(select, id);
            expect(current.feats.filter(f => f.grantedBy === 'eldritch-trickster').map(f => f.featId))
                .toEqual(id ? [id + '-dedication'] : []);
        }
    });
    it.each(CASI)('%s', async (_nome, crea, campo, attese) => {
        let character = crea();
        let salvato: Character | undefined;
        let selects = await tendine(character, c => { salvato = c; });
        // la prima voce di ogni tendina è «nessuna», col valore vuoto
        expect(selects.map(s => [...s.options].map(o => o.value))).toEqual(campo ? [['', ...attese]] : []);
        if (!campo) return;
        for (const value of [...attese, '']) {
            await scegli(selects[0], value);
            expect(salvato![campo]).toBe(value || undefined);
            expect(salvato).toEqual(recalculateCharacter({ ...character, [campo]: value || undefined }));
            character = salvato!;
            selects = await tendine(character, c => { salvato = c; });
            expect(selects[0].value).toBe(value);
        }
    });
});
