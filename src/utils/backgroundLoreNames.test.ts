import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getLoreNameIt, loreSubtypeTranslations } from '../data/translations';
import { it as italian } from '../i18n/it';
import { applyBackgroundSelection } from './characterSelections';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { normalizeLoreName } from './ancestryBackgroundEffects';

/* QA E1-4, O: tra le opzioni dell'Assicurazione si leggeva «Conoscenza (Plane Of Wood)», «(Plane Of Metal)», «(Clown)». Il nome della
 * Conoscenza in scheda ha tutte le iniziali maiuscole («Plane Of Wood») e la tabella lo cercava con le maiuscole esatte. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const labels = { language: 'it' as const, t: (key: string) => (italian as Record<string, string>)[key] || key, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
/** Le opzioni di un'Assicurazione presa al 2° livello da un personaggio con quel background */
const assuranceOptions = (name: string) => {
    const base = { ...createEmptyCharacter(), level: 2, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character;
    const withBackground = applyBackgroundSelection(base, backgrounds.find(b => b.name === name)!.id, undefined, undefined)!;
    const taken: CharacterFeat = { featId: 'assurance', level: 2, source: 'skill', slotType: 'skill' };
    const character = recalculateCharacter({ ...withBackground, feats: [...withBackground.feats, taken] });
    const index = character.feats.findIndex(f => f.featId === 'assurance' && f.level === 2);
    return getFeatPlanChoices(character, labels).find(s => s.parentId === `feat-${index}`)!.options.map(o => o.label);
};

/**
 * Nomi propri che in italiano restano come sono: luoghi, divinità e signori dei demoni, popoli, fazioni, scuole, il mazzo Harrow
 * (glossario). Un nome che si traduce non va qui: va in loreSubtypeTranslations, anche quando la forma italiana è la stessa (Goblin).
 */
const PROPER_NAMES = [
    'Absalom', 'Alkenstar', 'Aroden', 'Axis', 'Azlant', 'Azlanti', 'Belkzen', 'Breachill', 'Brigh', 'Cheliax', 'Chitterwood', 'Dahak',
    // Firebrand e Roseguard non stanno più qui: le organizzazioni si traducono (decisione dell'utente 2026-12-06, supera quella del 2026-11-26)
    'Deskari', 'Droskar', 'Goka', 'Gorum', 'Harrow', 'Highhelm', 'Hillcross', 'Isger', 'Kalistrade', 'Kintargo', 'Magaambya',
    'Mzali', 'Nantambu', 'Nidal', 'Otari', 'Quah', 'Ravounel', 'Razmir', 'Sandpoint', 'Sarenrae', 'Sekmin', 'Shelyn', 'Shory',
    'Thassilon', 'Treerazer', 'Urgathoa', 'Westcrown', 'Xin-Edasseril', 'Zevgavizeb',
];
describe('Conoscenze dei background in italiano', () => {
    it.each([
        ['Dendrologist', 'Conoscenza (Piano del Legno)'],
        ['Alloysmith', 'Conoscenza (Piano del Metallo)'],
        ['Clown', 'Conoscenza (Pagliacci)'],
        ['Borderborn', 'Conoscenza (Primo Mondo)'],
        ['Green-Touched', 'Conoscenza (Erboristeria)'],
        ['Driver', 'Conoscenza (Guida)'],
        ['Shadowcaller Outcast', 'Conoscenza (Oltretomba)'],
    ])('%s: tra le opzioni dell’Assicurazione «%s»', (name, expected) => {
        expect(assuranceOptions(name)).toContain(expected);
    });

    // La descrizione italiana del background nomina le sue Conoscenze: la scheda usa lo stesso nome
    it.each([
        ['Weaver', ['Cesteria', 'Arazzi', 'Tessitura']],
        ['The Returned', ['Primo Mondo']],
        ['Firebrand Follower', ['Incendiari']],
        ['Ruin Delver', ['Guardia della Rosa']],
    ])('%s', (name, subjects) => {
        const lores = backgrounds.find(b => b.name === name)!.loreOptions!.map(l => getLoreNameIt(normalizeLoreName(l)));
        expect(lores).toEqual(expect.arrayContaining(subjects.map(s => `Conoscenza (${s})`)));
    });

    it('i sei Piani si leggono anche con le iniziali maiuscole della scheda', () => {
        expect(['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood'].map(p => getLoreNameIt(normalizeLoreName(`Plane of ${p} Lore`))))
            .toEqual(['Piano dell\'Aria', 'Piano della Terra', 'Piano del Fuoco', 'Piano del Metallo', 'Piano dell\'Acqua', 'Piano del Legno'].map(s => `Conoscenza (${s})`));
    });

    // Uniformazioni D: le Conoscenze date dai talenti (di stirpe, di archetipo, Animal Actor) si leggono come nelle descrizioni
    // italiane, che le scrivono «Conoscenza (Elfi)»; prima la scheda mostrava «Conoscenza (Elf)», «(Catfolk)», «(Dueling)»…
    it.each([
        ['Elf Lore', 'Elfi'], ['Catfolk Lore', 'Felinidi'], ['Android Lore', 'Androidi'], ['Automaton Lore', 'Automi'],
        ['Centaur Lore', 'Centauri'], ['Awakened Animal Lore', 'Animali Risvegliati'], ['Skeletal Lore', 'Scheletri'],
        ['Lizardfolk Lore', 'Lucertoloidi'], ['Merfolk Lore', 'Marinidi'], ['Ratfolk Lore', 'Rattoidi'], ['Dueling Lore', 'Duello'],
        ['Espionage Lore', 'Spionaggio'], ['Loremaster Lore', 'Maestro di Sapere'], ['Folktales Lore', 'Leggende Popolari'],
        ['Canine Lore', 'Canidi'], ['Ursine Lore', 'Ursidi'], ['Primate Lore', 'Primati'], ['Alchemy Lore', 'Alchimia'],
    ])('talenti: %s = «Conoscenza (%s)»', (english, subject) => {
        expect(getLoreNameIt(normalizeLoreName(english))).toBe(`Conoscenza (${subject})`);
    });

    // «Netherworld» passava la guardia di prima perché anche la descrizione italiana lo scriveva in inglese: la fonte è l'elenco
    it('guardia: ogni Conoscenza dei background ha una traduzione, oppure è un nome proprio ammesso', () => {
        const translated = new Set(Object.keys(loreSubtypeTranslations).map(name => name.toLowerCase()));
        const allowed = new Set(PROPER_NAMES.map(name => name.toLowerCase()));
        const missing = new Set<string>();
        const used = new Set<string>();
        let checked = 0;
        for (const background of backgrounds) {
            for (const lore of background.loreOptions ?? []) {
                const english = normalizeLoreName(lore).replace(/\s*Lore$/, '').toLowerCase();
                checked++;
                if (allowed.has(english)) used.add(english);
                else if (!translated.has(english)) missing.add(`${background.name}: ${english}`);
            }
        }
        expect([...missing].sort()).toEqual([]);
        // l'elenco non invecchia: niente voci che nessun background usa, né voci che hanno ormai una traduzione
        expect([...allowed].filter(name => !used.has(name) || translated.has(name))).toEqual([]);
        expect(checked).toBeGreaterThan(300);
    });
});
