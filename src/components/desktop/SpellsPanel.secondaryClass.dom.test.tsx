// @vitest-environment happy-dom
/**
 * Dual Class (Gamemastery Guide p. 192, «They keep these spells entirely separate»): il pannello Incantesimi ha una sotto-linguetta per
 * la seconda classe incantatrice, con i suoi numeri e i suoi slot; spendere uno slot lì tocca solo il blocco della seconda classe.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getSpellcastingStats } from '../../utils/spellStats';
import { secondaryClassView } from '../../utils/secondaryClassView';
import { getSpells } from '../../data/pf2e-loader';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

function dual(first: string, second: string | undefined, level: number): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter(initializeSpellcastingForClass({
        ...c, id: `pg-dual-${first}-${second}`, level, classId: getClassIdByName(first)!,
        secondaryClassId: second ? getClassIdByName(second)! : undefined,
        variantRules: { ...c.variantRules, dualClass: !!second },
    }));
}

async function mount(character: Character, language: 'it' | 'en', onCharacterUpdate: (c: Character) => void = vi.fn()) {
    localStorage.setItem('pf2e-language', language);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} /></DiceRollerProvider></LanguageProvider>);
    });
}

const subtabs = () => Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).map(b => b.textContent?.trim());
const inner = () => container.querySelector<HTMLElement>('[data-testid="secondary-class-spells"]');

it('Mago leggendario al 20°: il dettaglio separa grado e livello con entrambe le varianti', async () => {
    const c = dual('Wizard', undefined, 20);
    for (const withoutLevel of [false, true]) {
        await mount({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: withoutLevel } }, 'it');
        const parts = Array.from(container.querySelectorAll('.stat-breakdown span')).map(s => s.textContent);
        expect(parts).toContain('Comp +8');
        expect(parts).toContain(withoutLevel ? 'Liv. +0' : 'Liv. +20');
    }
});

describe('pannello Incantesimi con due classi incantatrici', () => {
    it('IT: Mago + Chierico, due sotto-linguette con i nomi delle classi; la seconda mostra la CD del Chierico', async () => {
        const c = dual('Wizard', 'Cleric', 5);
        await mount(c, 'it');
        expect(subtabs().slice(0, 2)).toEqual(['Mago', 'Chierico']);
        expect(inner()).toBeNull();
        await act(async () => { container.querySelector<HTMLButtonElement>('[data-testid="secondary-class-subtab"]')!.click(); });
        const panel = inner()!;
        expect(panel).not.toBeNull();
        // un solo menu di sotto-linguette: il pannello interno non ha il suo
        expect(container.querySelectorAll('.spell-subtabs')).toHaveLength(1);
        const dc = getSpellcastingStats(secondaryClassView(c)!).spellDC;
        expect(panel.querySelector('.spell-dc-section .stat-value')?.textContent).toContain(String(dc));
    });

    it('EN: stessi nomi in inglese', async () => {
        await mount(dual('Wizard', 'Cleric', 5), 'en');
        expect(subtabs().slice(0, 2)).toEqual(['Wizard', 'Cleric']);
    });

    it('un lancio nella seconda classe spende uno slot solo del suo blocco (Mago + Stregone, Force Barrage)', async () => {
        const base = dual('Wizard', 'Sorcerer', 3);
        const barrage = getSpells().find(s => s.name === 'Force Barrage')!.id;
        const c = recalculateCharacter({ ...base, secondarySpellcasting: { ...base.secondarySpellcasting!, knownSpells: [...base.secondarySpellcasting!.knownSpells, barrage] } });
        const onCharacterUpdate = vi.fn();
        await mount(c, 'en', onCharacterUpdate);
        await act(async () => { container.querySelector<HTMLButtonElement>('[data-testid="secondary-class-subtab"]')!.click(); });
        const cast = inner()!.querySelector<HTMLButtonElement>('.spell-cast-btn:not(.focus-spell):not([disabled])');
        expect(cast).not.toBeNull();
        await act(async () => { cast!.click(); });
        expect(onCharacterUpdate).toHaveBeenCalled();
        const updated: Character = onCharacterUpdate.mock.calls.at(-1)![0];
        expect(updated.classId).toBe(getClassIdByName('Wizard'));
        expect(updated.secondaryClassId).toBe(getClassIdByName('Sorcerer'));
        const usedSecond = Object.values(updated.secondarySpellcasting!.spellSlots).reduce((n, s) => n + s.used, 0);
        const usedFirst = Object.values(updated.spellcasting!.spellSlots).reduce((n, s) => n + s.used, 0);
        expect(usedSecond).toBe(1);
        expect(usedFirst).toBe(0);
        expect(updated.spellcasting?.tradition).toBe('arcane');
    });

    it('Guerriero + Mago: si apre direttamente sulla linguetta della seconda classe', async () => {
        await mount(dual('Fighter', 'Wizard', 3), 'it');
        expect(subtabs()[0]).toBe('Mago');
        expect(inner()).not.toBeNull();
        // il CSS che salva le sotto-linguette sul telefono vale solo se il pannello annidato è figlio diretto di quello esterno
        const outer = inner()!.parentElement!;
        expect(outer.classList.contains('spells-panel')).toBe(true);
        expect([...outer.children].some(el => el.classList.contains('spell-subtabs'))).toBe(true);
    });

    it('Guerriero + Chierico: preparare dal pannello della seconda classe tocca solo i suoi slot, non PF, talenti, TS e competenze del Guerriero', async () => {
        const c = dual('Fighter', 'Cleric', 5);
        let latest = c;
        await mount(c, 'en', u => { latest = u; });
        await act(async () => { inner()!.querySelector<HTMLElement>('.spell-row.placeholder')!.click(); });
        const item = document.body.querySelector<HTMLElement>('.spell-list-item');
        expect(item).not.toBeNull();
        await act(async () => { item!.click(); });
        await act(async () => { document.body.querySelector<HTMLButtonElement>('.add-spell-btn')!.click(); });
        expect(latest).not.toBe(c);
        // il primo segnaposto è un trucchetto: per chi prepara, i trucchetti scelti stanno tra i noti
        const chosen = (b: Character['spellcasting']) => [...(b?.knownSpells ?? []), ...Object.values(b?.preparedSlots ?? {}).flat().filter(s => s?.spellId)];
        expect(chosen(latest.secondarySpellcasting)).toHaveLength(1);
        expect(chosen(latest.spellcasting)).toHaveLength(0);
        // poi uno slot di rango 1 (preparato davvero)
        await mount(latest, 'en', u => { latest = u; });
        await act(async () => { inner()!.querySelector<HTMLElement>('#spell-rank-rows-1 .spell-row.placeholder')!.click(); });
        await act(async () => { document.body.querySelector<HTMLElement>('.spell-list-item')!.click(); });
        await act(async () => { document.body.querySelector<HTMLButtonElement>('.add-spell-btn')!.click(); });
        expect(Object.values(latest.secondarySpellcasting!.preparedSlots ?? {}).flat().filter(s => s?.spellId)).toHaveLength(1);
        expect(chosen(latest.spellcasting)).toHaveLength(0);
        for (const key of ['classId', 'secondaryClassId', 'level', 'hitPoints', 'feats', 'saves', 'perception', 'skills', 'weaponProficiencies', 'armorProficiencies', 'classDCProficiency', 'classKeyAbility'] as const) {
            expect(latest[key], key).toEqual(c[key]);
        }
    });

    it('Doppia Classe spenta con la linguetta della seconda classe aperta: torna alla linguetta predefinita, mai vuota', async () => {
        const c = dual('Wizard', 'Cleric', 5);
        await mount(c, 'it');
        await act(async () => { container.querySelector<HTMLButtonElement>('[data-testid="secondary-class-subtab"]')!.click(); });
        expect(inner()).not.toBeNull();
        await mount(recalculateCharacter({ ...c, variantRules: { ...c.variantRules, dualClass: false } }), 'it');
        expect(container.querySelector('[data-testid="secondary-class-subtab"]')).toBeNull();
        expect(container.querySelector('.subtab-btn.active')?.textContent?.trim()).toBe('Mago');
        expect(container.querySelector('.spell-rank-toggle')).not.toBeNull();
    });

    it('i ranghi aperti o chiusi della seconda classe si salvano a parte: chiudere il suo rango 1 non chiude quello della prima', async () => {
        const c = dual('Wizard', 'Cleric', 5);
        await mount(c, 'en');
        await act(async () => { container.querySelector<HTMLButtonElement>('[data-testid="secondary-class-subtab"]')!.click(); });
        await act(async () => { inner()!.querySelector<HTMLButtonElement>('.spell-rank-toggle')!.click(); });
        const saved = JSON.parse(localStorage.getItem('pf2e-spell-rank-open') ?? '{}');
        expect(Object.keys(saved)).toEqual([`${c.id}#second-class`]);
    });

    it('senza Dual Class nessuna linguetta in più', async () => {
        await mount(dual('Wizard', undefined, 3), 'it');
        expect(container.querySelector('[data-testid="secondary-class-subtab"]')).toBeNull();
    });
});
