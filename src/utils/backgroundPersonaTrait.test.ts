/** BE-21, Curtain Call backgrounds: the persona trait of the PC has its box, and the one the background names trains its extra Lore. */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes, ancestries, backgrounds } from '../data';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import translated from '../data/i18n/backgrounds.it.json';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';

const labels = (language: 'en' | 'it') => ({ t: (key: string) => (language === 'it' ? italian : english)[key] || key, language, getName: (e: { name: string; nameIt?: string }) => (language === 'it' && e.nameIt) || e.name });
const sheet = (name: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, backgroundId: backgrounds.find(b => b.name === name)!.id, ...extra,
});
const lores = (c: Character) => c.skills.filter(s => /\blore$/i.test(s.name) && s.proficiency !== 'untrained').map(s => s.name.toLowerCase()).sort();
const box = (c: Character, language: 'en' | 'it' = 'en') => getFeaturePlanChoices(c, labels(language)).find(s => s.id === 'background-persona');

const cases: Array<[string, string, string, string]> = [
    ['Always Chosen Last', 'games lore', 'persona-underdog', 'scouting lore'],
    ['Amateur Director', 'theater lore', 'persona-leader', 'scribing lore'],
    ['Art Tutor', 'art lore', 'persona-scholar', 'academia lore'],
    ['Bully or Baiter?', 'underworld lore', 'persona-warrior', 'warfare lore'],
    ['Sideshow Scion', 'games lore', 'persona-wildcard', 'circus lore'],
    ['Supportive Sponsor', 'herbalism lore', 'persona-guardian', 'library lore'],
    ['Town Troublemaker', 'underworld lore', 'persona-scoundrel', 'norgorber lore'],
    ['Wandering Libertine', 'shelyn lore', 'persona-flirt', 'sailing lore'],
];

describe('BE-21: tratto di persona di Curtain Call', () => {
    it.each(cases)('%s: senza scelta solo %s; con %s anche %s', (name, base, trait, extra) => {
        const c = sheet(name);
        expect(lores(c)).toEqual([base]);
        const slot = box(c)!;
        expect(slot.value).toBe('');
        expect(slot.options).toHaveLength(8);
        const chosen = slot.select(c, trait);
        expect(chosen.backgroundChoices).toEqual({ persona: trait });
        expect(lores(chosen)).toEqual([base, extra].sort());
        const other = box(chosen)!.select(chosen, trait === 'persona-flirt' ? 'persona-leader' : 'persona-flirt');
        expect(lores(other)).toEqual([base]);
        expect(lores(recalculateCharacter({ ...chosen, level: 20 }))).toEqual([base, extra].sort());
    });

    it('nessuna chiave Foundry a schermo, in entrambe le lingue', () => {
        for (const language of ['en', 'it'] as const) {
            const slot = box(sheet('Art Tutor'), language)!;
            for (const text of [slot.prompt, ...slot.options.map(o => o.label)]) expect(text).not.toMatch(/PF2E|Trait Persona/);
        }
        expect(box(sheet('Art Tutor'))!.options.map(o => o.label).sort()).toEqual(['Flirt', 'Guardian', 'Leader', 'Scholar', 'Scoundrel', 'Underdog', 'Warrior', 'Wildcard']);
    });

    it('in italiano i nomi approvati', () => {
        const slot = box(sheet('Art Tutor'), 'it')!;
        expect(slot.prompt).toBe('Tratto di persona');
        expect(slot.options.map(o => o.label)).toEqual(['Seduttore', 'Guardiano', 'Leader', 'Studioso', 'Canaglia', 'Sfavorito', 'Guerriero', 'Jolly']);
    });

    // the translated description names the trait with the same word as the box
    it.each(cases)('%s: la descrizione italiana usa il nome della casella', (name, _base, trait) => {
        const label = box(sheet(name), 'it')!.options.find(o => o.value === trait)!.label;
        // read from the translation file: `backgrounds` is filled once per worker, with or without the Italian texts depending on
        // which test file filled it first (isolate: false)
        const descriptions: Record<string, string> = translated.descriptions;
        expect(descriptions[backgrounds.find(b => b.name === name)!.id]).toContain(`tratto di persona ${label}`);
    });

    it('un background senza la regola non ha la casella', () => {
        expect(box(sheet('Acolyte'))).toBeUndefined();
    });
});
