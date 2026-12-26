// @vitest-environment happy-dom
/**
 * Composizioni (Player Core, Composition Spells): Contro Esibizione è un incantesimo di focalizzazione (costa 1 Punto), Inno
 * Coraggioso un trucchetto (gratis). La scheda e la stampa li distinguono dal tratto «cantrip», non da «composition».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getSpells } from '../../data/pf2e-loader';
import { getSpellIdByName } from '../../utils/magusSpellcasting';
import { splitFocusSpells } from '../../utils/spellListData';
import { getSpellPrintData } from '../../utils/printSpells';
import { buildSpellPageLines } from '../../utils/printSpellPage';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const id = (name: string) => getSpellIdByName(name)!;
const byName = (name: string) => getSpells().find(s => s.id === id(name))!;

function bard(current: number): Character {
    const c = createEmptyCharacter();
    return {
        ...c, id: 'pg-composizioni', level: 5, classId: getClassIdByName('Bard')!,
        spellcasting: {
            tradition: 'occult', spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: {}, knownSpells: [],
            focusPool: { current, max: 1 }, focusSpells: [id('Courageous Anthem'), id('Counter Performance')],
        },
    } as Character;
}

describe('composizioni: trucchetti e incantesimi di focalizzazione', () => {
    it('splitFocusSpells: Contro Esibizione fra gli incantesimi, Inno di Coraggio fra i trucchetti', () => {
        const split = splitFocusSpells([byName('Courageous Anthem'), byName('Counter Performance')]);
        expect(split.cantrips.map(s => s.name)).toEqual(['Courageous Anthem']);
        expect(split.spells.map(s => s.name)).toEqual(['Counter Performance']);
    });

    it('stampa: Contro Esibizione ha il rango degli incantesimi di focalizzazione, l\'Inno no', () => {
        const lines = buildSpellPageLines(getSpellPrintData(bard(1), getSpells()), 'it', 5);
        const row = (name: string) => lines.find(l => l.kind === 'spell' && l.name === name) as { rank?: number } | undefined;
        expect(row('Contro Esibizione')?.rank).toBe(3);
        expect(row('Inno di Coraggio')).toBeDefined();
        expect(row('Inno di Coraggio')?.rank).toBeUndefined();
    });
});

describe('«Lancia» sugli incantesimi di focalizzazione', () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        localStorage.clear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        localStorage.clear();
    });

    async function mountFocus(character: Character, onCharacterUpdate: (c: Character) => void) {
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} /></DiceRollerProvider></LanguageProvider>);
        });
        const tab = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).find(b => /focaliz/i.test(b.textContent ?? ''));
        if (tab) await act(async () => { tab.click(); });
    }

    const castButton = (spell: string) => Array.from(container.querySelectorAll<HTMLElement>('.spell-row'))
        .find(r => r.querySelector('.spell-row-name')?.textContent?.startsWith(spell))!
        .querySelector<HTMLButtonElement>('.spell-cast-btn')!;
    const group = (spell: string) => castButton(spell).closest('.spell-level-group')!.querySelector('h5')!.textContent;

    it('Contro Esibizione sta fra gli incantesimi di focalizzazione e spende 1 Punto', async () => {
        const update = vi.fn();
        await mountFocus(bard(1), update);
        expect(group('Contro Esibizione')).toBe('Incantesimi di focalizzazione');
        await act(async () => { castButton('Contro Esibizione').click(); });
        expect(update.mock.calls[0][0].spellcasting.focusPool.current).toBe(0);
    });

    it('il trucchetto non spende Punti e si lancia anche con la Riserva vuota', async () => {
        const update = vi.fn();
        await mountFocus(bard(1), update);
        await act(async () => { castButton('Inno di Coraggio').click(); });
        for (const call of update.mock.calls) expect(call[0].spellcasting.focusPool.current).toBe(1);
        await mountFocus(bard(0), update);
        expect(castButton('Inno di Coraggio').disabled).toBe(false);
        expect(castButton('Contro Esibizione').disabled).toBe(true);
    });
});
