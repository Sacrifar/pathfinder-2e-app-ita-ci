// @vitest-environment happy-dom
/**
 * Colonna «Danni» di un incantesimo innato (Palla di Fuoco da Retaggio): il tipo di danno è un'icona con title e aria-label = parola,
 * in inglese e in italiano (stesso componente DamageFormula delle righe del repertorio).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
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

const innateCaster = (): Character => {
    const base = createEmptyCharacter();
    const fireball = getSpells().find(s => s.name === 'Fireball')!.id;
    const c = recalculateCharacter({
        ...base, id: 'pg-innate-icon', level: 10, classId: getClassIdByName('Sorcerer')!,
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'arcane', knownSpells: [] },
    } as Character);
    // l'innato si aggiunge DOPO il ricalcolo (che lo ricostruisce dalle sorgenti)
    return { ...c, spellcasting: { ...c.spellcasting!, innateSpells: [{ spellId: fireball, uses: 1, maxUses: 1, source: 'Heritage', sourceType: 'heritage', tradition: 'arcane', keyAbility: 'cha' }] } } as Character;
};

describe.each([['en', 'fire'], ['it', 'fuoco']] as const)('riga innata, lingua %s', (lang, word) => {
    it(`Palla di Fuoco innata: icona del fuoco con title e aria-label «${word}»`, async () => {
        localStorage.setItem('pf2e-language', lang);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={innateCaster()} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
        const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement;
        expect(tab, 'sotto-scheda innati').toBeTruthy();
        await act(async () => { tab.click(); });
        // il gruppo del rango 3 è chiuso di default: lo si apre dal suo titolo
        const toggle = Array.from(container.querySelectorAll<HTMLButtonElement>('.spell-rank-toggle')).find(b => /\b3\b/.test(b.textContent ?? ''));
        if (toggle) await act(async () => { toggle.click(); });
        const icon = container.querySelector('.spell-row-damage .damage-type-icon');
        expect(icon, 'icona nella colonna Danni').toBeTruthy();
        expect(icon!.getAttribute('title')).toBe(word);
        expect(icon!.querySelector('svg')?.getAttribute('aria-label')).toBe(word);
        expect(icon!.querySelector('svg')?.getAttribute('data-icon')).toBe('fire');
    });
});
