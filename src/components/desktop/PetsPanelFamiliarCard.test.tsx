/**
 * Carta del famiglio (causa N04): Acrobazia, le altre abilità, la visione crepuscolare e i PF correnti.
 * Player Core p. 259: «It uses 3 + your level as its modifier for Perception, Acrobatics, and Stealth, and just your level as its modifier for
 * other skill checks»; «Your pet has 5 Hit Points per level»; «Your pet has low-light vision».
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { setActiveLanguage } from '../../utils/defaultLanguage';
import { createAnimalCompanion, createFamiliar } from '../../data/pets';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import { calculateFamiliarStats, changeFamiliarHp, isFamiliarPet, type FamiliarPet } from '../../utils/petStats';
import { PetsPanel } from './PetsPanel';

afterEach(() => {
    vi.unstubAllGlobals();
    setActiveLanguage(null);
});

const render = (character: Character, language: 'en' | 'it') => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined, removeItem: () => undefined });
    return renderToStaticMarkup(createElement(LanguageProvider, null,
        createElement(DiceRollerProvider, null, createElement(PetsPanel, { character, onCharacterUpdate: () => undefined }))));
};
const visible = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

const master = (level: number, patch: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level, ...patch });

const familiar = (abilities: string[] = []): FamiliarPet => {
    const pet = createFamiliar('Pip', abilities);
    if (!isFamiliarPet(pet)) throw new Error('expected familiar');
    return pet;
};

const card = (owner: Character, pet: Pet, language: 'en' | 'it' = 'en') => visible(render({ ...owner, pets: [pet] }, language));

describe('carta del famiglio: abilità e sensi', () => {
    it('mostra Acrobazia come Percezione e Furtività e le altre abilità col livello', () => {
        const text = card(master(7), familiar());
        expect(text).toContain('Perception: 10');
        expect(text).toContain('Acrobatics: 10');
        expect(text).toContain('Stealth: 10');
        expect(text).toContain('Other skills: +7');
    });

    it('in italiano', () => {
        const text = card(master(7), familiar(), 'it');
        expect(text).toContain('Acrobazia: 10');
        expect(text).toContain('Altre abilità: +7');
        expect(text).toContain('Sensi: visione crepuscolare');
    });

    it('con la competenza senza livello le altre abilità valgono 0 (GM Core)', () => {
        const text = card(master(7, { variantRules: { proficiencyWithoutLevel: true } as Character['variantRules'] }), familiar());
        expect(text).toContain('Other skills: +0');
        expect(text).toContain('Acrobatics: 3');
    });

    it('la visione crepuscolare c\'è anche senza abilità sensoriali, e gli altri sensi si aggiungono', () => {
        expect(card(master(3), familiar())).toContain('Senses: low-light vision');
        expect(card(master(3), familiar(['fam-scent']))).toMatch(/Senses: low-light vision, scent \(imprecise, 30 ft\)/);
    });
});

describe('carte dei compagni animali: il senso «scent»', () => {
    it.each(['wolf', 'bear', 'cat', 'horse', 'snake', 'badger', 'shark'])('%s: in italiano è «Fiuto», non «Olfatto»', type => {
        const owner = master(7);
        const text = card(owner, createAnimalCompanion('Zanna', type, 7), 'it');
        expect(text).toMatch(/Fiuto \(impreciso, (9|18) m\)/);
        expect(text).not.toContain('Olfatto');
    });
});

describe('carta del famiglio: PF correnti', () => {
    it('un famiglio nuovo è a PF pieni e ha i pulsanti per cambiarli', () => {
        const markup = render({ ...master(7), pets: [familiar()] }, 'en');
        expect(visible(markup)).toContain('HP: 35 / 35');
        expect(markup).toContain('data-testid="familiar-hp-minus"');
        expect(markup).toContain('data-testid="familiar-hp-plus"');
    });

    it('il danno si salva, non scende sotto 0 e non supera il massimo', () => {
        const owner = master(7);
        const hurt = changeFamiliarHp(familiar(), owner, -5);
        expect(hurt.data.hitPoints).toEqual({ current: 30, max: 35 });
        expect(card(owner, hurt)).toContain('HP: 30 / 35');
        expect(changeFamiliarHp(hurt, owner, -99).data.hitPoints?.current).toBe(0);
        expect(changeFamiliarHp(hurt, owner, 99).data.hitPoints?.current).toBe(35);
    });

    it('salendo di livello il famiglio a PF pieni segue il massimo, quello ferito tiene i PF e il livello che torna non perde nulla', () => {
        const owner = master(7);
        const full = changeFamiliarHp(changeFamiliarHp(familiar(), owner, -5), owner, 5);
        expect(calculateFamiliarStats(full, master(8)).hitPoints).toEqual({ current: 40, max: 40 });
        const hurt = changeFamiliarHp(familiar(), owner, -5);
        expect(calculateFamiliarStats(hurt, master(8)).hitPoints).toEqual({ current: 30, max: 40 });
        expect(calculateFamiliarStats(hurt, master(2)).hitPoints).toEqual({ current: 10, max: 10 });
        expect(calculateFamiliarStats(hurt, owner).hitPoints).toEqual({ current: 30, max: 35 });
    });

    it('con Robusto il massimo è 7 per livello e il famiglio a PF pieni lo segue', () => {
        const pet = familiar(['fam-tough']);
        expect(calculateFamiliarStats(pet, master(7)).hitPoints).toEqual({ current: 49, max: 49 });
        expect(card(master(7), pet)).toContain('HP: 49 / 49');
    });
});
