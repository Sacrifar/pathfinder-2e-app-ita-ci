/** Testi esatti dei menu delle scelte in italiano: ciò che la guardia choiceMenusItalian (che vede solo «diverso dall'inglese») non controlla. */
import { beforeAll, describe, expect, it } from 'vitest';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameItBySlug } from '../data/translations';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getBattleForms } from '../data/battleForms';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { localizeChoiceValue } from './choiceLabel';
import { getBattleFormChoiceOptionLabel } from './battleFormTab';
import { namedOptionLabel } from './namedOptionLabel';
import { spellQuestionIt } from './spellQuestionIt';

type Lang = 'en' | 'it';
const tOf = (language: Lang) => { const d = (language === 'it' ? itDict : enDict) as Record<string, string>; return (k: string) => d[k] ?? k; };
const labelsFor = (language: Lang) => ({ language, t: tOf(language), getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) });

beforeAll(async () => { await loadContentTranslations(); });

function slotsOf(featName: string, language: Lang) {
    const feat = getFeats().find(f => f.name === featName)!;
    const classId = classes.find(c => c.name === 'Fighter')!.id;
    const character = { ...createEmptyCharacter(), level: 20, classId, feats: [{ featId: feat.id, level: Math.max(1, feat.level), source: 'class', slotType: 'class', choices: [] }] } as Character;
    return getFeatPlanChoices(character, labelsFor(language));
}
const labelsOf = (featName: string, language: Lang, slot: number) => slotsOf(featName, language)[slot].options.map(o => o.label);

describe('nomi di armi, stirpi e lignaggi', () => {
    it('nome italiano dei dati e categoria con le parole della scheda', () => {
        const option = { label: 'Air Repeater (simple)', value: 'Air Repeater', nameKind: 'equipment' as const };
        expect(namedOptionLabel(option, 'it', tOf('it'))).toBe('Ripetitore ad Aria (semplice)');
        expect(namedOptionLabel(option, 'en', tOf('en'))).toBe('Air Repeater (simple)');
        expect(namedOptionLabel({ label: 'Awakened Animal', value: 'x', nameKind: 'ancestry' }, 'it', tOf('it'))).toBe('Animale Risvegliato');
    });

    it('il menu di Armi non Convenzionali è in italiano e in ordine alfabetico italiano', () => {
        const labels = labelsOf('Unconventional Weaponry', 'it', 0);
        expect(labels).toContain('Ripetitore ad Aria (semplice)');
        expect(labels.filter(l => /\((simple|martial|advanced)\)$/.test(l))).toEqual([]);
        expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })));
    });
});

describe('domande sugli incantesimi', () => {
    it.each([
        ['1st-rank divine spell', 'Incantesimo divino di 1° grado'],
        ['Choose 2nd-rank or lower arcane innate spell', 'Scegli un incantesimo arcano innato di 2° grado o inferiore'],
        ['Choose 5th-rank or lower arcane innate spell (enhancement)', 'Scegli un incantesimo arcano innato di 5° grado o inferiore (potenziamento)'],
        ['Choose 3rd-rank occult spell (enchantment/illusion)', 'Scegli un incantesimo occulto di 3° grado (ammaliamento o illusione)'],
        ['Choose 1st-rank occult or divine spell', 'Scegli un incantesimo occulto o divino di 1° grado'],
    ])('%s', (english, italian) => {
        expect(spellQuestionIt(english)).toBe(italian);
    });

    it('arrivano nel menu del talento', () => {
        expect(slotsOf('Minor Deific Power', 'it').map(s => s.prompt)).toEqual(['Trucchetto divino', 'Incantesimo divino di 1° grado']);
        expect(slotsOf('Core Attunement', 'it')[1].prompt).toBe('Scegli un incantesimo arcano innato di 2° grado o inferiore');
    });

    it('Sputo di Drago non offre il trucchetto di prima del Remaster, che non concede nulla', () => {
        expect(labelsOf('Dragon Spit', 'it', 0)).toEqual(['Arco Elettrico', 'Combustione', 'Raggio di Gelo', 'Spruzzo Acido']);
    });

    it('se era già scelto, la domanda torna aperta', () => {
        const feat = getFeats().find(f => f.name === 'Dragon Spit')!;
        const saved = (choice: string) => getFeatPlanChoices({ ...createEmptyCharacter(), level: 5,
            feats: [{ featId: feat.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: [choice] }] } as Character, labelsFor('it'))[0].value;
        expect(saved('produce-flame')).toBe('');
        const old = { ...createEmptyCharacter(), level: 5,
            feats: [{ featId: feat.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['produce-flame'] }] } as Character;
        for (const [language, note] of [['it', 'Salvato: Produrre Fiamma, non valido'], ['en', 'Saved: Produce Flame, not valid']] as const) {
            // La casella lo dice e il pannello dei talenti pure; il valore salvato resta
            const box = getFeatPlanChoices(old, labelsFor(language))[0];
            expect(box.stalePick).toEqual({ label: language === 'it' ? 'Produrre Fiamma' : 'Produce Flame', reason: 'unavailable' });
            expect(tOf(language)('featChoice.staleUnavailable').replace('{name}', box.stalePick!.label)).toBe(note);
            expect(getFeatChoiceDisplayLabels(old, labelsFor(language)).get(0)).toEqual([note]);
        }
        expect(old.feats[0].choices).toEqual(['produce-flame']);
        expect(saved('ignition')).toBe('ignition');
    });
});

describe('scelta dell\'arma del seme', () => {
    // Le altre regole della casella (una sola domanda, schede vecchie) stanno in verdantSeed.test.ts
    it('Arma Verdeggiante: le armi della casella e quella scelta col nome italiano', () => {
        const feat = getFeats().find(f => f.name === 'Verdant Weapon')!;
        // Ricalcolato: senza le competenze del Druido l'elenco delle armi e' vuoto
        const character = recalculateCharacter({ ...createEmptyCharacter(), level: 4, classId: classes.find(c => c.name === 'Druid')!.id,
            druidVerdantWeapon: getWeapons().find(w => w.name === 'Staff')!.id,
            feats: [{ featId: feat.id, level: 1, source: 'class', slotType: 'class', choices: [] }] } as unknown as Character);
        const entry = character.feats.findIndex(f => f.featId === feat.id);
        const slot = getFeatPlanChoices(character, labelsFor('it')).find(s => s.parentId === `feat-${entry}`)!;
        const labels = slot.options.map(o => o.label);
        expect(labels).toEqual(expect.arrayContaining(['Bastone', 'Randello', 'Falcetto', 'Lancia']));
        expect(labels).not.toContain('Staff');
        expect(slot.options.find(o => o.value === slot.value)?.label).toBe('Bastone');
        expect(getFeatChoiceDisplayLabels(character, labelsFor('it')).get(entry)).toEqual(['Bastone']);
    });
});

describe('oggetti, forme di battaglia, geni', () => {
    it('i valori che sono slug di oggetti portano il nome italiano, apostrofo compreso', () => {
        expect(getContentNameItBySlug('equipment', 'knaves-standard')).toBe('Stendardo del Furfante');
        expect(localizeChoiceValue('arcane-standard-greater', 'it', tOf('it'))).toBe('Stendardo Arcano (Superiore)');
    });

    it('in inglese portano il nome vero dell\'oggetto, con parentesi e apostrofo', () => {
        expect(localizeChoiceValue('arcane-standard-greater', 'en', tOf('en'))).toBe('Arcane Standard (Greater)');
        expect(localizeChoiceValue('knaves-standard-greater', 'en', tOf('en'))).toBe('Knave\'s Standard (Greater)');
    });

    it('in italiano le voci di un elenco di nomi sono in ordine alfabetico italiano, il valore salvato resta', () => {
        const feat = getFeats().find(f => f.name === 'Minor Deific Power')!;
        const character = { ...createEmptyCharacter(), level: 20, feats: [{ featId: feat.id, level: 8, source: 'class', slotType: 'class', choices: [] }] } as unknown as Character;
        const boxes = getFeatPlanChoices(character, labelsFor('it')).filter(s => s.options.length > 3);
        expect(boxes.length).toBeGreaterThan(0);
        for (const box of boxes) {
            const shown = box.options.map(o => o.label);
            expect(shown).toEqual([...shown].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })));
        }
    });

    it('l\'ordine non cambia con gli altri talenti: «Sapienza» è un\'abilità, un mistero e un dominio', () => {
        const entry = (name: string) => ({ featId: getFeats().find(f => f.name === name)!.id, level: 2, source: 'class', slotType: 'class', choices: [] });
        const boxes = (...names: string[]) => getFeatPlanChoices({ ...createEmptyCharacter(), level: 20, feats: names.map(entry) } as unknown as Character, labelsFor('it'));
        const listed = (all: ReturnType<typeof boxes>) => all.filter(s => s.parentId === 'feat-0').map(s => s.options.map(o => o.label));
        for (const first of ['Domain Initiate', 'Oracle Dedication', 'Dual Studies']) {
            for (const other of ['Domain Initiate', 'Oracle Dedication', 'Dual Studies'].filter(n => n !== first)) {
                expect(listed(boxes(first, other)), `${first} + ${other}`).toEqual(listed(boxes(first)));
            }
            for (const shown of listed(boxes(first))) expect(shown).toEqual([...shown].sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' })));
        }
    });

    it('Forma di Melma', () => {
        const form = getBattleForms().find(f => f.name === 'Ooze Form')!;
        expect(form.choices[0].options.map(o => getBattleFormChoiceOptionLabel(o.key, o.label, 'it', tOf('it'))))
            .toEqual(['Budino Nero', 'Cubo Gelatinoso', 'Melma Grigia', 'Gelatina Ocra']);
    });

    it('Forma di Verme: il nome del talento e delle creature', () => {
        const form = getBattleForms().find(f => f.name === 'Worm Form')!;
        expect(form.choices.flatMap(c => c.options.map(o => getBattleFormChoiceOptionLabel(o.key, o.label, 'it', tOf('it'))))).toContain('Verme Purpureo');
    });

    it('i geni sono scritti come nomi', () => {
        const classId = classes.find(c => c.name === 'Sorcerer')!.id;
        const genie = getSpecializationsForClass(classId).flatMap(type => type.options).find(o => /Genie/.test(o.name))!;
        const character = { ...createEmptyCharacter(), level: 20, classId, classSpecializationId: genie.id } as Character;
        const options = getFeaturePlanChoices(character, labelsFor('it')).flatMap(s => s.options.map(o => o.label));
        expect(options).toEqual(expect.arrayContaining(['Janni', 'Jaathoom', 'Ifrit', 'Faydhaan', 'Jabali']));
    });
});
