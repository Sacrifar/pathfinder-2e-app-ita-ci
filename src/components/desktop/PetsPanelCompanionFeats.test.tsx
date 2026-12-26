/**
 * Scheda Compagni: la carta del famiglio mostra i numeri del padrone, e i talenti Compagno Reincarnato e Compagno Spirituale Specializzato
 * danno la specializzazione al compagno animale (quella del secondo è «spirit-blessed», obbligata).
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { setActiveLanguage } from '../../utils/defaultLanguage';
import { createAnimalCompanion, createFamiliar } from '../../data/pets';
import { createEmptyCharacter, type Character, type CompanionSpecialization, type Pet } from '../../types/character';
import { buildReference } from '../../utils/__reference__/buildReference';
import { readSheet } from '../../utils/__reference__/readSheet';
import fighterSpec from '../../utils/__reference__/specs/fighter';
import { calculateCompanionStats, isAnimalCompanionPet } from '../../utils/petStats';
import { getCompanionSpecializationSlots, resolveCompanionSpecializations } from '../../utils/companionStage';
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

const owner = (level: number, feats: Array<[string, number]>): Character => ({
    ...createEmptyCharacter(),
    level,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const, slotType: 'class' as const })),
});

const wolf = (specializations: CompanionSpecialization[] = []) => {
    const pet = createAnimalCompanion('Lupo', 'wolf', 14);
    if (!isAnimalCompanionPet(pet)) throw new Error('expected animal companion');
    return { ...pet, data: { ...pet.data, specializations } };
};

describe('carta del famiglio', () => {
    it('mostra CA e tiri salvezza del padrone e Percezione 3 + livello', () => {
        const master = buildReference(fighterSpec, 7);
        const sheet = readSheet(master);
        const text = visible(render({ ...master, pets: [createFamiliar('Pip', [])] as Pet[] }, 'en'));
        expect(text).toContain(`AC: ${sheet.ac}`);
        expect(text).toContain(`Fortitude: ${sheet.fortitude}`);
        expect(text).toContain(`Reflex: ${sheet.reflex}`);
        expect(text).toContain(`Will: ${sheet.will}`);
        expect(text).toContain('Perception: 10');
        expect(text).toContain('Stealth: 10');
    });
});

describe('specializzazione del compagno animale', () => {
    // Compagno Spirituale Specializzato è un talento d'archetipo: senza la sua Dedizione non ha effetto
    const RIVETHUN: [string, number] = ['rivethun-involutionist-dedication', 2];

    it.each<[string, Array<[string, number]>]>([
        ['reincarnated-companion', []], ['z74e0oQxRSiviC91', []], ['specialized-spirit-companion', [RIVETHUN]], ['lffwKBOaUgWUC9KJ', [RIVETHUN]],
    ])(
        '%s: una specializzazione dal 14°, nessuna sotto', (featId, dedication) => {
            const character = owner(14, [...dedication, [featId, 14]]);
            expect(getCompanionSpecializationSlots(character)).toBe(1);
            expect(getCompanionSpecializationSlots({ ...character, level: 13 })).toBe(0);
        });

    it('anche il compagno megafauna e quello addestrato prendono quella di Compagno Reincarnato', () => {
        const character = owner(14, [['reincarnated-companion', 14]]);
        expect(getCompanionSpecializationSlots(character, { megafauna: true })).toBe(1);
        expect(getCompanionSpecializationSlots(character, { trainedAnimal: true })).toBe(1);
    });

    it('Compagno Spirituale Specializzato: la prima è spirit-blessed anche senza spunta, e dà i benefici generali', () => {
        const character = owner(14, [RIVETHUN, ['specialized-spirit-companion', 14]]);
        expect(resolveCompanionSpecializations(character, [])).toEqual(['spirit-blessed']);
        expect(resolveCompanionSpecializations(character, ['wrecker'])).toEqual(['spirit-blessed']);
        const stats = calculateCompanionStats(wolf(), character)!;
        expect(stats.abilities.map(a => a.id)).toEqual(expect.arrayContaining(['ac-specialized', 'ac-spec-spirit-blessed']));
        expect(stats.perception.rank).toBe('master');
        // senza il talento la scelta salvata non vale (e non si cancella)
        expect(resolveCompanionSpecializations(owner(14, [RIVETHUN]), ['spirit-blessed'])).toEqual([]);
    });

    it('con un secondo talento di specializzazione si aggiunge quella scelta', () => {
        const twice = owner(16, [RIVETHUN, ['specialized-spirit-companion', 14], ['specialized-spirit-companion', 16]]);
        expect(resolveCompanionSpecializations(twice, ['wrecker'])).toEqual(['wrecker', 'spirit-blessed']);
        const druid = owner(14, [RIVETHUN, ['specialized-companion-druid', 14], ['specialized-spirit-companion', 14]]);
        expect(resolveCompanionSpecializations(druid, ['racer', 'wrecker'])).toEqual(['racer', 'spirit-blessed']);
    });

    it('la scheda Compagni la mostra in italiano, attiva e non disattivabile', () => {
        const markup = render({ ...owner(14, [RIVETHUN, ['specialized-spirit-companion', 14]]), pets: [wolf()] as Pet[] }, 'it');
        const button = /<button[^>]*>Benedetto dagli Spiriti<\/button>/.exec(markup)?.[0] ?? '';
        expect(button).toContain('aria-pressed="true"');
        expect(button).toContain('disabled=""');
        expect(visible(markup)).toContain('tocco fantasma');
    });
});
