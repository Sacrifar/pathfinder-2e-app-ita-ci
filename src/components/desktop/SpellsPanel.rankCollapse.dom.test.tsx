// @vitest-environment happy-dom
/**
 * S11 (D6): i ranghi del repertorio sono comprimibili. DOM reale (react-dom/client + happy-dom) su un Bardo (incantatore spontaneo).
 * Livello 10: tutto aperto; livello 20: solo il rango più alto è aperto di partenza; la scelta si ricorda per personaggio.
 * Nessuna logica di gioco cambia: il contatore slot N/M resta visibile da compresso.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type ArchetypeSpellcastingEntry, type Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

/** Bardo del livello dato: un rango per ogni rango fino a `maxRank`, 3 slot ciascuno (2 usati al rango 3). */
function bard(level: number, maxRank: number, id = 'pg-s11'): Character {
    const base = createEmptyCharacter();
    const spellSlots: NonNullable<Character['spellcasting']>['spellSlots'] = {};
    for (let r = 1; r <= maxRank; r++) spellSlots[r] = { max: 3, used: r === 3 ? 2 : 0 };
    return {
        ...base, id, level, classId: getClassIdByName('Bard')!,
        spellcasting: { ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots },
    };
}

/** Mago (preparato) del livello dato, con slot 1..maxRank (3 ciascuno, 1 al rango 10). */
function wizard(level: number, maxRank: number, id = 'pg-s11'): Character {
    const base = createEmptyCharacter();
    const spellSlots: NonNullable<Character['spellcasting']>['spellSlots'] = {};
    for (let r = 1; r <= maxRank; r++) spellSlots[r] = { max: r === 10 ? 1 : 3, used: 0 };
    return {
        ...base, id, level, classId: getClassIdByName('Wizard')!,
        spellcasting: { ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots, knownSpells: [] },
    };
}

async function mount(character: Character): Promise<void> {
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>);
    });
}

const toggleOf = (rank: number): HTMLButtonElement | undefined =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => (b.textContent ?? '').trim() === `Spell Rank ${rank}`);
const rowsOf = (rank: number | string): Element | null => container.querySelector(`[id="spell-rank-rows-${rank}"]`);
const countOf = (rank: number): string | undefined =>
    toggleOf(rank)?.closest('.spell-level-header')?.querySelector('[data-testid="slot-count"]')?.textContent ?? undefined;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('SpellsPanel: ranghi comprimibili (S11)', () => {
    it('livello 10: tutti i ranghi aperti; il clic sul rango 3 nasconde le sue righe e solo quelle', async () => {
        await mount(bard(10, 5));
        for (let r = 1; r <= 5; r++) {
            expect(toggleOf(r)?.getAttribute('aria-expanded')).toBe('true');
            expect(rowsOf(r)).not.toBeNull();
        }
        await act(async () => { toggleOf(3)!.click(); });
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('false');
        expect(rowsOf(3)).toBeNull();
        expect(toggleOf(3)!.hasAttribute('aria-controls')).toBe(false);
        for (const r of [1, 2, 4, 5]) {
            expect(toggleOf(r)!.getAttribute('aria-expanded')).toBe('true');
            expect(rowsOf(r)).not.toBeNull();
        }
    });

    it('da compresso il contatore degli slot resta visibile; un secondo clic riapre', async () => {
        await mount(bard(10, 5));
        expect(countOf(3)).toBe('1/3');
        await act(async () => { toggleOf(3)!.click(); });
        expect(countOf(3)).toBe('1/3');
        await act(async () => { toggleOf(3)!.click(); });
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('true');
        expect(rowsOf(3)).not.toBeNull();
    });

    it('il pulsante ha nome e descrizione nella lingua corrente (it)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await mount(bard(10, 5));
        const btn = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => (b.textContent ?? '').includes('3'))!;
        expect(btn.textContent).toContain('Rango');
        expect(btn.getAttribute('title')).toBe('Comprimi questo rango');
        await act(async () => { btn.click(); });
        expect(btn.getAttribute('title')).toBe('Espandi questo rango');
    });

    it('livello 20 (ranghi 1-10): di partenza sono aperti il 10 e il 9; un clic apre quello scelto senza chiudere gli altri', async () => {
        await mount(bard(20, 10));
        expect(toggleOf(10)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(9)!.getAttribute('aria-expanded')).toBe('true');
        expect(rowsOf(10)).not.toBeNull();
        expect(rowsOf(9)).not.toBeNull();
        for (let r = 1; r <= 8; r++) {
            expect(toggleOf(r)!.getAttribute('aria-expanded')).toBe('false');
            expect(rowsOf(r)).toBeNull();
            expect(countOf(r)).toMatch(/^\d\/3$/);
        }
        await act(async () => { toggleOf(3)!.click(); });
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('true');
        expect(rowsOf(3)).not.toBeNull();
        expect(toggleOf(9)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(10)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(4)!.getAttribute('aria-expanded')).toBe('false');
    });

    it('livello 18 (rango più alto 9): è aperto solo il 9', async () => {
        await mount(bard(18, 9));
        expect(toggleOf(9)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(8)!.getAttribute('aria-expanded')).toBe('false');
    });

    it('incantatore preparato (Mago): L20 apre 9 e 10, L11 solo il 6', async () => {
        await mount(wizard(20, 10));
        for (let r = 1; r <= 10; r++) expect(toggleOf(r)!.getAttribute('aria-expanded')).toBe(r >= 9 ? 'true' : 'false');
        expect(rowsOf(10)).not.toBeNull();
        expect(rowsOf(1)).toBeNull();
        await mount(wizard(11, 6));
        for (let r = 1; r <= 6; r++) expect(toggleOf(r)!.getAttribute('aria-expanded')).toBe(r === 6 ? 'true' : 'false');
        await act(async () => { toggleOf(2)!.click(); });
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('true');
        expect(rowsOf(2)).not.toBeNull();
    });

    it('voce archetipo (chiave a:<slug>:<rango>): comprimibile, il rango più alto della voce è aperto da L11', async () => {
        const base = bard(11, 6);
        const entry: ArchetypeSpellcastingEntry = {
            archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared',
            keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 }, 2: { max: 2, used: 0 }, 3: { max: 1, used: 0 } },
            knownSpells: [], cantrips: 0,
        };
        await mount({ ...base, spellcasting: { ...base.spellcasting!, archetypeEntry: entry } });
        expect(rowsOf('a:wizard-dedication:3')).not.toBeNull();
        expect(rowsOf('a:wizard-dedication:2')).toBeNull();
        expect(rowsOf('a:wizard-dedication:1')).toBeNull();
        const archToggles = Array.from(container.querySelectorAll<HTMLButtonElement>('.archetype-spellcasting-section .spell-rank-toggle'));
        expect(archToggles).toHaveLength(3);
        await act(async () => { archToggles[0].click(); });
        expect(rowsOf('a:wizard-dedication:1')).not.toBeNull();
        expect(rowsOf('a:wizard-dedication:3')).not.toBeNull();
        const saved = JSON.parse(localStorage.getItem('pf2e-spell-rank-open') ?? '{}');
        expect(saved['pg-s11']['a:wizard-dedication:1']).toBe(true);
    });

    it('una scelta esplicita sopravvive al cambio di livello 11 → 10 → 11', async () => {
        await mount(bard(11, 6));
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('false');
        await act(async () => { toggleOf(2)!.click(); });   // apre il 2 (esplicito)
        await act(async () => { toggleOf(6)!.click(); });   // chiude il 6 (esplicito)
        await mount(bard(10, 5));
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(1)!.getAttribute('aria-expanded')).toBe('true');   // predefinito L10: tutto aperto
        await mount(bard(11, 6));
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(6)!.getAttribute('aria-expanded')).toBe('false');
        expect(toggleOf(1)!.getAttribute('aria-expanded')).toBe('false');
    });

    it('lo storage dei ranghi non viene riletto a ogni render dello stesso personaggio', async () => {
        // La spia sta su `localStorage` (l'istanza): in happy-dom `Storage.prototype.getItem` non intercetta e il test passava sempre
        const spy = vi.spyOn(localStorage, 'getItem');
        const reads = () => spy.mock.calls.filter(c => c[0] === 'pf2e-spell-rank-open').length;
        try {
            await mount(bard(11, 6));
            const readsAtMount = reads();
            expect(readsAtMount, 'la spia vede le letture: il primo mount legge lo storage').toBeGreaterThanOrEqual(1);
            await mount(bard(11, 6));
            await mount(bard(12, 6));
            // i render successivi dello stesso personaggio non rileggono lo storage
            expect(reads() - readsAtMount).toBe(0);
            await act(async () => { toggleOf(2)!.click(); });
            // il clic scrive (legge l'intero oggetto una volta per fondere la scelta); i render no
            expect(reads() - readsAtMount).toBeLessThanOrEqual(1);
        } finally {
            spy.mockRestore();
        }
    });

    it('al primo mount lo storage dei ranghi viene letto una sola volta', async () => {
        const spy = vi.spyOn(localStorage, 'getItem');
        try {
            await mount(bard(11, 6, 'pg-unico'));
            const reads = spy.mock.calls.filter(c => c[0] === 'pf2e-spell-rank-open').length;
            expect(reads).toBe(1);
        } finally {
            spy.mockRestore();
        }
    });

    it('la scelta si ricorda per personaggio: riaprendo la scheda resta, un altro personaggio ha i suoi predefiniti', async () => {
        await mount(bard(20, 9, 'pg-a'));
        await act(async () => { toggleOf(3)!.click(); });
        await act(async () => { root.unmount(); });
        root = createRoot(container);
        await mount(bard(20, 9, 'pg-a'));
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('true');
        await mount(bard(20, 9, 'pg-b'));
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('false');
        expect(toggleOf(9)!.getAttribute('aria-expanded')).toBe('true');
        await mount(bard(20, 9, 'pg-a'));   // di nuovo il primo: la sua scelta torna
        expect(toggleOf(3)!.getAttribute('aria-expanded')).toBe('true');
    });

    it('storage illeggibile o bloccato: i predefiniti valgono e il clic non lancia', async () => {
        localStorage.setItem('pf2e-spell-rank-open', '{non json');
        await mount(bard(20, 9));
        expect(toggleOf(9)!.getAttribute('aria-expanded')).toBe('true');
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('false');
        await act(async () => { toggleOf(2)!.click(); });
        expect(toggleOf(2)!.getAttribute('aria-expanded')).toBe('true');
    });
});
