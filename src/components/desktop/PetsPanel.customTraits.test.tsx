// @vitest-environment happy-dom
// I tratti scritti nel Pacchetto Personalizzato (CustomPetEditor) stanno sulla carta del compagno e nella sua stampa, per i quattro tipi.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { createAnimalCompanion, createEidolon, createFamiliar } from '../../data/pets';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { calculateCompanionStats, isAnimalCompanionPet } from '../../utils/petStats';
import { emptyCustomPets, resetCustomPetsCache, setCustomPets } from '../../utils/customPets';
import { getPrintCompanions } from '../../utils/printCompanions';
import type { CustomAnimalCompanion, CustomEidolon, CustomFamiliar, CustomOtherCompanion } from '../../types/customPets';
import { PetsPanel } from './PetsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const attributes = { str: 2, dex: 2, con: 1, int: -4, wis: 1, cha: 0 };
const attacks = [{ name: 'Bite', die: 'd6' as const, damageType: 'piercing', traits: [] }];
const base = { description: '', attacks, senses: '', speed: { land: 25 } };
// «Plant» in inglese e maiuscolo, «Bestia» in italiano, una frase che non è un tratto del gioco
const animal: CustomAnimalCompanion = {
    ...base, id: 'custom:felce', name: 'Fern Hound', traits: ['Plant', 'Bestia', 'Servitore di Nethys'],
    hp: 8, size: 'small', canBeLarger: false, attributes, skill: 'stealth',
};
const other: CustomOtherCompanion = {
    ...base, id: 'custom:golem', name: 'Golem', traits: ['construct'], minLevel: 1, hp: 8, size: 'medium', attributes,
    ranks: { fortitude: 'trained', reflex: 'trained', will: 'trained', perception: 'trained', unarmored: 'trained', unarmed: 'trained' },
};
const eidolon: CustomEidolon = {
    ...base, id: 'custom:nebbia', name: 'Mist', traits: ['fey'], tradition: 'primal', canBeSmall: false, skills: [],
    types: [{ name: 'Bruiser', attributes, acBonus: 2, dexCap: 3 }],
};
const familiar: CustomFamiliar = {
    id: 'custom:ombra', name: 'Shade', description: '', traits: ['spirit'], requiredAbilities: [], specials: [], awarded: [],
};

let cleanups: (() => void)[] = [];
beforeEach(() => {
    localStorage.clear();
    resetCustomPetsCache();
    setCustomPets({ ...emptyCustomPets(), animalCompanions: [animal], others: [other], eidolons: [eidolon], familiars: [familiar] });
});
afterEach(() => { cleanups.forEach(fn => fn()); cleanups = []; localStorage.clear(); resetCustomPetsCache(); });

const sheet = (): Character => ({
    ...createEmptyCharacter(), level: 4,
    pets: [
        createAnimalCompanion('Felce', animal.id, 4),
        createAnimalCompanion('Sasso', other.id, 4),
        createEidolon('Velo', eidolon.id, 4),
        createFamiliar('Ombra', [], familiar.id),
    ],
});

function cardTexts(character: Character, language: 'it' | 'en'): string[] {
    localStorage.setItem('pf2e-language', language);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<LanguageProvider><DiceRollerProvider><PetsPanel character={character} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>));
    cleanups.push(() => { act(() => root.unmount()); host.remove(); });
    return [...host.querySelectorAll('.pet-card')].map(card => card.textContent ?? '');
}

const EXPECTED = {
    it: ['Tratti: Vegetale, Bestia, Servitore di Nethys', 'Tratti: Costrutto', 'Tratti: Fatato', 'Tratti: Spirito'],
    en: ['Traits: Plant, Beast, Servitore di Nethys', 'Traits: Construct', 'Traits: Fey', 'Traits: Spirit'],
};

describe('tratti dei compagni personalizzati', () => {
    it('mantiene la grafia dei tratti propri sulla carta e sull’attacco', () => {
        setCustomPets({ ...emptyCustomPets(), animalCompanions: [{ ...animal, traits: ['figlio di Luna'],
            attacks: [{ ...attacks[0], traits: ['agile-5', 'filo-di-Luna'] }] }] });
        const [card] = cardTexts({ ...createEmptyCharacter(), level: 4, pets: [createAnimalCompanion('Felce', animal.id, 4)] }, 'it');
        expect.soft(card).toContain('figlio di Luna');
        expect(card).toContain('agile-5, filo-di-Luna');
    });

    for (const language of ['it', 'en'] as const) {
        it(`sulle quattro carte (${language})`, () => {
            const cards = cardTexts(sheet(), language);
            expect(cards).toHaveLength(4);
            EXPECTED[language].forEach((line, index) => expect(cards[index]).toContain(line));
        });

        it(`nella stampa dei compagni (${language})`, () => {
            const printed = getPrintCompanions(sheet(), language).map(card => card.lines.find(l => l.id === 'traits')?.text);
            expect(printed).toEqual(EXPECTED[language].map(line => line.slice(line.indexOf(': ') + 2)));
        });
    }

    it('un tratto scritto a mano e dato anche da una specializzazione compare una volta sola', () => {
        const pet = createAnimalCompanion('Felce', animal.id, 15);
        if (!isAnimalCompanionPet(pet)) throw new Error('not a companion');
        const commander: Character = {
            ...createEmptyCharacter(), level: 15,
            feats: [{ featId: 'peerless-mascot-companion', level: 14, source: 'class', slotType: 'class' } as Character['feats'][number]],
        };
        const stats = calculateCompanionStats({ ...pet, data: { ...pet.data, specializations: ['peerless-mascot'] } }, commander)!;
        expect(stats.addedTraits).toEqual(['plant', 'beast', 'Servitore di Nethys']);
    });

    // Le schede salvate prima del lotto 3b hanno i nomi vecchi dei tratti scritti a mano
    it('un tratto scritto in italiano si riconosce col nome di oggi e con quello di prima', () => {
        const typed = (traits: string[]) => {
            setCustomPets({ ...emptyCustomPets(), animalCompanions: [{ ...animal, traits }] });
            const pet = createAnimalCompanion('Felce', animal.id, 4);
            if (!isAnimalCompanionPet(pet)) throw new Error('not a companion');
            return calculateCompanionStats(pet, { ...createEmptyCharacter(), level: 4 })!.addedTraits;
        };
        expect(typed(['Vegetale', 'Fatato', 'nefando', 'Sacrilego'])).toEqual(['plant', 'fey', 'fiend', 'unholy']);
        expect(typed(['Pianta', 'Fata', 'immondo', 'Empio'])).toEqual(['plant', 'fey', 'fiend', 'unholy']);
    });

    it('un famiglio normale non ha la riga dei tratti', () => {
        const [card] = cardTexts({ ...createEmptyCharacter(), level: 4, pets: [createFamiliar('Gatto')] }, 'it');
        expect(card).not.toContain('Tratti:');
    });
});
