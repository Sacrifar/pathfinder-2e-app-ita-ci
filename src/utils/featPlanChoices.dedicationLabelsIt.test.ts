import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getFeats } from '../data';
import { getDeityById } from '../data/deities';
import { getContentNameIt } from '../data/translations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { localizePrerequisite } from './spellText';

beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    // Con isolate:false le cache di getSpells()/getFeats() possono essere state costruite da un altro file prima del caricamento
    // delle traduzioni (nameIt vuoto): il nome IT si risolve quindi dal dizionario, non dal solo campo nameIt dell'entita'.
    getName: entity => language === 'it'
        ? entity.nameIt || (['spell', 'feat', 'action', 'background', 'condition'] as const).map(c => getContentNameIt(c, entity.name)).find(Boolean) || entity.name
        : entity.name,
});
const withFeat = (featId: string): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
    feats: [{ featId, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] }],
} as Character);

describe('Dedizioni: etichette delle scelte in IT', () => {
    it('Dedizione del Mago: le scuole arcane usano i nomi IT della classe Mago, i value restano gli id', () => {
        // Include both restricted schools in the localization check.
        const c = withFeat('wizard-dedication');
        const all = { ...c, feats: [...c.feats, ...['elementalist-dedication', 'runelord-dedication'].map(featId => ({ ...c.feats[0], featId }))] };
        const slot = (language: 'en' | 'it') => getFeatPlanChoices(all, labels(language)).find(s => s.id === 'feat-0-school')!;
        const itSlot = slot('it');
        const schools = getAllArcaneSchools();
        expect(itSlot.options.length).toBe(schools.length);
        for (const school of schools) {
            const opt = itSlot.options.find(o => o.value === school.id)!;
            expect(opt.label, school.name).toBe(school.nameIt);
        }
        expect(itSlot.options.find(o => o.label === 'Scuola Elementale')).toBeDefined();
        const enSlot = slot('en');
        for (const school of schools) expect(enSlot.options.find(o => o.value === school.id)?.label).toBe(school.name);
    });

    it('scansione: nessuna etichetta IT di un ChoiceSet di Dedizione resta identica a quella EN quando esiste una traduzione', () => {
        const dedications = getFeats().filter(f => f.traits.includes('dedication'));
        expect(dedications.length).toBeGreaterThan(50);
        // Lacuna nota: "Baba Yaga" e' un nome proprio.
        // (Le armature "Light Short" di Campione/Guardiano/Sentinella sono tradotte dal 2026-11-18, B537; i 4 tipi di dinamo Sterling dal 2026-11-19.)
        const KNOWN_GAPS = /(\/ baba-yaga:)/;
        const untranslated: string[] = [];
        for (const feat of dedications) {
            const ch = withFeat(feat.id);
            const itSlots = getFeatPlanChoices(ch, labels('it'));
            const enSlots = getFeatPlanChoices(ch, labels('en'));
            for (const itSlot of itSlots) {
                const enSlot = enSlots.find(s => s.id === itSlot.id);
                if (!enSlot || itSlot.text) continue;
                for (const o of itSlot.options) {
                    const enLabel = enSlot.options.find(e => e.value === o.value)?.label;
                    // Mortal Herald now asks for the deity. A space in a proper name (Sun Wukong)
                    // says nothing about its translation. Check both labels against the deity itself.
                    if (feat.id === 'mortal-herald-dedication' && itSlot.id === 'feat-0-deity') {
                        const deity = getDeityById(o.value)!;
                        expect(enLabel).toBe(deity.name);
                        expect(o.label).toBe(deity.nameIt || deity.name);
                        continue;
                    }
                    if (enLabel && o.label === enLabel && /[A-Za-z]{4,}/.test(enLabel) && /\s|School|Order|Doctrine|Patron/.test(enLabel)) {
                        untranslated.push(`${feat.id} / ${itSlot.id} / ${o.value}: ${o.label}`);
                    }
                }
            }
        }
        expect(untranslated.filter(l => !KNOWN_GAPS.test(l))).toEqual([]);
    });

    it('prerequisito "You have a spellcasting class feature" (Dedizione del Mago da Guerra) tradotto in IT', () => {
        expect(localizePrerequisite('You have a spellcasting class feature.', 'it')).toBe('Hai un privilegio di classe da incantatore.');
        expect(localizePrerequisite('You have a spellcasting class feature.', 'en')).toBe('You have a spellcasting class feature.');
    });
});
