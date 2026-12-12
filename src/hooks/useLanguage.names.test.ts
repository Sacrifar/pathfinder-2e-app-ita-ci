import { afterEach, beforeAll, describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getDragonDiscipleSummary } from '../utils/dragonDisciple';
import { getFeatById } from '../data';
import type { Character } from '../types/character';
import { capitalizeFirst, LanguageProvider, useLocalizedFeatName } from './useLanguage';
import { getContentNameIt } from '../data/translations';
import { loadContentTranslations } from '../data/i18n';
import { setActiveLanguage } from '../utils/defaultLanguage';

describe('capitalizeFirst', () => {
    it('capitalizza solo la prima lettera', () => {
        expect(capitalizeFirst('survival')).toBe('Survival');
        expect(capitalizeFirst('')).toBe('');
    });
});

describe('nomi talenti hard-coded nelle modali', () => {
    beforeAll(async () => {
        await loadContentTranslations();
    });

    it.each([
        'Gunslinger Dedication', 'Psychic Dedication', 'Swashbuckler Dedication', 'Thaumaturge Dedication',
        'Werecreature Dedication', 'Spirit Familiar (Animist)', 'Spirit Familiar (Witch)', 'Basic Lesson', 'Cackle',
        // Witch: familiar aliases and headings outside the Feats tab.
        'Improved Familiar', 'Improved Familiar (Witch)', 'Improved Familiar (Familiar Master)',
        "Familiar's Language", 'Stitched Familiar', 'Hex Focus', 'Split Hex', 'Hex Master',
        // Alchemist, Beast Lord, Dragon Disciple, Druid, Oracle and Sorcerer.
        'Alchemical Familiar', 'Debilitating Bomb', 'Invigorating Elixir', 'Revivifying Mutagen', 'Pernicious Poison',
        'Pack of the Beast Lord', 'Breath of the Dragon', 'Breath of the Dragon (Dragon Disciple)',
        'Claws of the Dragon', 'Shape of the Dragon',
        'Insect Shape', 'Elemental Shape', 'Dragon Shape', 'Plant Shape', 'Monstrosity Shape',
        'Advanced Revelation', 'Greater Revelation', 'Wild Magic', 'Familiar Spell', 'Arcane School Spell',
        // Feat references inside Commander / Werecreature explanatory text.
        'Plant Banner', 'Banner Twirl', "Banner's Inspiration", 'Beastkin Resilience',
        // Psychic: the category helper localizes every entry, including unselected feats.
        'Ancestral Mind', 'Counter Thought', 'Mental Buffer', 'Psychic Rapport',
        'Mental Balm', 'Psi Burst', 'Warp Space',
        'Astral Tether', 'Homing Beacon', 'Psi Strikes', 'Thoughtform Summoning', 'Violent Unleash',
        'Inertial Barrier', 'Parallel Breakthrough', 'Sixth Sense', 'Strain Mind',
        'Brain Drain', "Dark Persona's Presence", 'Mental Static', 'Remove Presence', 'Thoughtsense', 'Whispering Steps',
        'Dream Guise', 'Emotional Surge', 'Impose Order', 'Scour the Library', 'Signature Spell Expansion',
        'Amp Focus', 'Foreseen Failure', 'No', 'Psi Catastrophe',
        'Conscious Spell Specialization', 'Deep Roots', 'Shatter Space',
        'Constant Levitation', 'Target of Psychic Ire', 'Wandering Thoughts',
        'All in Your Head', 'Cranial Detonation', 'Twin Psyche',
        'Become Thought', 'Mind Over Matter', 'Autonomic Psychic Action', 'Unlimited Potential',
    ])('%s ha una traduzione italiana', (name) => {
        expect(getContentNameIt('feat', name)).toBeTruthy();
    });

    it.each([
        ['Improved Familiar', 'Famiglio Migliorato'],
        ['Improved Familiar (Witch)', 'Famiglio Migliorato (Strega)'],
        ['Improved Familiar (Familiar Master)', 'Famiglio Migliorato (Maestro di Famigli)'],
        ["Familiar's Language", 'Linguaggio del Famiglio'],
        ['Stitched Familiar', 'Famiglio Cucito'],
        ['Breath of the Dragon', 'Soffio del Drago'],
        ['Breath of the Dragon (Dragon Disciple)', 'Soffio del Drago (Discepolo del Drago)'],
        ['Wild Magic', 'Magia Selvaggia'],
        ['Familiar Spell', 'Incantesimo del Famiglio'],
        ['Werecreature Dedication', 'Dedizione della Creatura Mutaforma'],
        ['Beastkin Resilience', 'Resilienza Bestiale'],
        ['Rapid Hybridization', 'Ibridazione Rapida'],
        ['Counterspell (Prepared)', 'Controincantesimo (Preparato)'],
        ['Counterspell (Spontaneous)', 'Controincantesimo (Spontaneo)'],
        ['Clever Counterspell', 'Controincantesimo Astuto'],
        ["Master's Counterspell", 'Controincantesimo del Maestro'],
        ['Sin Counterspell', 'Controincantesimo del Peccato'],
        ['Mythic Counterspell', 'Controincantesimo Mitico'],
    ])('%s risolve il nome esatto senza perdere le varianti', (name, expected) => {
        expect(getContentNameIt('feat', name)).toBe(expected);
    });
});


describe('nomi localizzati nei dettagli dopo una scelta', () => {
    beforeAll(async () => {
        await loadContentTranslations();
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        setActiveLanguage(null); // il render server non smonta il provider: niente lingua registrata che sopravvive ai file seguenti
    });

    const names = [
        ["Alchemical Familiar", "Famiglio Alchemico"],
        ["Debilitating Bomb", "Bomba Debilitante"],
        ["Invigorating Elixir", "Elisir Rinvigorente"],
        ["Revivifying Mutagen", "Mutageno Rivitalizzante"],
        ["Pernicious Poison", "Veleno Pernicioso"],
        ["Insect Shape", "Forma di Insetto"],
        ["Elemental Shape", "Forma Elementale"],
        ["Dragon Shape", "Forma di Drago"],
        ["Plant Shape", "Forma Vegetale"],
        ["Monstrosity Shape", "Forma di Mostro"],
        ["Claws of the Dragon", "Artigli del Drago"],
        ["Shape of the Dragon", "Sembianze del Drago"],
        ["Cackle", "Risata Sguaiata"],
        ["Hex Focus", "Concentrazione del Maleficio"],
        ["Greater Revelation", "Rivelazione Maggiore"],
        ["Domain Acumen", "Acume del Dominio"],
    ] as const;

    it.each(names)('%s conserva la traduzione del dataset', (name, expected) => {
        expect(getContentNameIt('feat', name)).toBe(expected);
    });

    it.each(['en', 'it'] as const)('l’hook segue la lingua %s per tutti i nomi', (language) => {
        vi.stubGlobal('localStorage', { getItem: () => language });
        function Names() {
            const featName = useLocalizedFeatName();
            return names.map(([name]) => featName(name)).join(' | ');
        }
        expect(renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(Names) })))
            .toBe(names.map(([name, translated]) => language === 'it' ? translated : name).join(' | '));
    });
});

describe('stato Artigli/Forma del Discepolo del Drago', () => {
    it.each(['slug', 'rawId'] as const)('riconosce i talenti tramite %s e rispetta il livello', (format) => {
        const ids = ['claws-of-the-dragon', 'shape-of-the-dragon'];
        const feats = ids.map((id, index) => {
            const feat = getFeatById(id);
            expect(feat).toBeDefined();
            return { featId: format === 'rawId' ? feat!.rawId : id, level: index === 0 ? 4 : 14 };
        });
        const character = { level: 14, feats } as Character;
        expect(getDragonDiscipleSummary(character)).toMatchObject({ hasClaws: true, hasDragonForm: true, dragonFormRank: 7 });
        expect(getDragonDiscipleSummary({ ...character, level: 3 })).toMatchObject({ hasClaws: false, hasDragonForm: false });
        expect(character.feats).toHaveLength(2);
        expect(getDragonDiscipleSummary({ ...character, level: 16 }).dragonFormRank).toBe(8);
    });
});

describe('etichette e dettagli bilingui delle modali', () => {
    beforeAll(async () => {
        await loadContentTranslations();
    });
    const english: Record<string, string> = en;
    const translated: Record<string, string> = italian;

    it('copre in entrambe le lingue tutte le chiavi dei nuovi dettagli', () => {
        const prefixes = ['alchemist.field.', 'alchemist.elixirEffect.', 'alchemist.bombEffect.', 'alchemist.poisonStage.', 'oracle.curse.', 'oracle.domain.', 'sorcerer.bloodMagic.', 'druid.formType.'];
        const keys = Object.keys(english).filter(key => prefixes.some(prefix => key.startsWith(prefix)));
        expect(keys.length).toBeGreaterThan(0);
        for (const key of keys) {
            expect(translated[key], key).toBeTruthy();
            expect(translated[key], key).not.toBe(english[key]);
            expect(translated[key], key).not.toContain('?');
            expect(translated[key].match(/\{[^}]+\}/g) ?? [], key).toEqual(english[key].match(/\{[^}]+\}/g) ?? []);
        }
    });

    it.each(['alchemist.itemBonus', 'beastLord.appliesWhen', 'beastLord.packDesc', 'dragonDisciple.currentType'])('%s è disponibile in entrambe le lingue', (key) => {
        expect(english[key]).toBeTruthy();
        expect(translated[key]).toBeTruthy();
    });

    it('riusa i nomi coerenti nelle descrizioni Hex e nelle etichette', () => {
        expect(italian['label.cantrip']).toBe('Trucchetto');
        expect(italian['witch.noFocusHexes']).toBe('Nessun maleficio conosciuto');
        expect(italian['witch.useCackle'].replace('{feat}', getContentNameIt('feat', 'Cackle')!)).toContain('Risata Sguaiata');
        expect(italian['alchemist.elixirEffect.elixir-of-life-minor']).toBe('Recupera 1d8 PF');
        expect(italian['druid.classDescription']).toContain('natura stessa');
    });
});
