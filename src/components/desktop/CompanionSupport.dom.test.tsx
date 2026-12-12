// @vitest-environment happy-dom
/**
 * Beneficio di supporto del compagno animale sulle carte delle armi: spunta «Supporto: …» per ogni compagno che ne ha uno; accesa, la carta mostra
 * i tiri del beneficio (companionSupport.ts) e il suo testo. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, Pet } from '../../types';
import { classes, getWeapons } from '../../data';
import { createAnimalCompanion } from '../../data/pets';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let saved: Character;
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    document.body.innerHTML = '';
    localStorage.clear();
});

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const fighter = (pets: Pet[]): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    pets,
    equipment: [{ id: sword().id, instanceId: 'a', name: 'Longsword', bulk: 1, invested: false, worn: false, wielded: { hands: 1 } } as unknown as EquippedItem],
});

const Harness = ({ start }: { start: Character }) => {
    const [character, setCharacter] = useState(start);
    saved = character;
    return <WeaponsPanel character={character} onCharacterUpdate={setCharacter} />;
};
const mount = (character: Character) => act(() => { root.render(<LanguageProvider><DiceRollerProvider><Harness start={character} /></DiceRollerProvider></LanguageProvider>); });
const card = () => Array.from(document.querySelectorAll<HTMLElement>('.weapon-card')).find(n => (n.textContent ?? '').includes(sword().nameIt!))!;
const toggles = () => Array.from(card().querySelectorAll<HTMLElement>('[data-testid="companion-support-toggle"]'));
const pet = (type: string, name: string): Pet => ({ ...createAnimalCompanion(name, type, 5), id: `pet-${type}` });

describe('carta dell\'arma: il compagno ti Supporta', () => {
    it('senza compagni animali non c\'è nessuna spunta', () => {
        mount(fighter([]));
        expect(toggles()).toHaveLength(0);
    });

    it('cinghiale: la spunta accende il sanguinamento sulla carta e si salva sul personaggio', () => {
        mount(fighter([pet('boar', 'Grufolo')]));
        const [toggle] = toggles();
        expect(toggle.textContent).toContain('Supporto: Zanne Squarcianti (Grufolo)');
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
        act(() => { toggle.querySelector('input')!.click(); });
        expect(saved.companionSupport).toEqual(['pet-boar']);
        const button = card().querySelector('[data-testid="strike-persistent-button"]')!;
        expect(button.textContent).toContain('1d6');
        expect(button.textContent).toContain('bersaglio nella portata del compagno');
        expect(card().querySelector('[data-testid="companion-support-text"]')!.textContent).toContain('sanguinament');
        act(() => { toggles()[0].querySelector('input')!.click(); });
        expect(saved.companionSupport).toEqual([]);
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
    });

    it('orso e lupo: due spunte; l\'orso aggiunge «Danni del compagno», senza «persistente»', () => {
        mount(fighter([pet('bear', 'Bruno'), pet('wolf', 'Zanna')]));
        expect(toggles()).toHaveLength(2);
        act(() => { toggles()[0].querySelector('input')!.click(); });
        const button = card().querySelector('[data-testid="strike-support-button"]')!;
        expect(button.textContent).toContain('Danni del compagno 1d8');
        expect(button.textContent).not.toContain('persistent');
        expect(card().querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
    });
});
