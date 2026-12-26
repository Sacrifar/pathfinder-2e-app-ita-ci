import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt, getLoreNameIt } from '../data/translations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { classes, ancestries, backgrounds } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { FAVORED_TERRAINS } from './featChoiceParsing';
import { buildLevelSections } from '../components/desktop/levelSections';
import type { PlanChoiceLabels } from './planChoiceTypes';

// E9b / QA v4 C-L3: English strings left in the Italian plan (Lore subcategory prompt, raw Lore value, tradition, "One Terrain").
beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});
const withFeat = (featId: string, choices: string[], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
    feats: [{ featId, level: 2, source: 'class' as const, slotType: 'class' as const, choices }], ...extra,
} as Character);

describe('plan choice prompts', () => {
    it('Additional Lore: the prompt is a translatable key, not the English sentence', () => {
        const slot = getFeatPlanChoices(withFeat('additional-lore', []), labels('it')).find(s => s.id === 'feat-0-lore')!;
        expect(slot.prompt).toBe(italian['featChoice.loreSubcategory']);
        expect(slot.prompt).not.toMatch(/Lore subcategory/);
        const en_ = getFeatPlanChoices(withFeat('additional-lore', []), labels('en')).find(s => s.id === 'feat-0-lore')!;
        expect(en_.prompt).toBe(en['featChoice.loreSubcategory']);
    });
    it('Weapon Proficiency and Unconventional Weaponry prompts are translated too', () => {
        for (const [featId, key] of [['weapon-proficiency', 'featChoice.advancedWeapon'], ['unconventional-weaponry', 'featChoice.uncommonWeapon']] as const) {
            const prompts = getFeatPlanChoices(withFeat(featId, []), labels('it')).map(s => s.prompt);
            expect(prompts, featId).toContain(italian[key]);
        }
    });
    it('the tradition options of Eldritch Archer Dedication are localized', () => {
        const slot = getFeatPlanChoices(withFeat('eldritch-archer-dedication', ['arcane']), labels('it')).find(s => s.id === 'feat-0-tradition')!;
        expect(slot.options.find(o => o.value === 'arcane')?.label).toBe('Arcano');
        expect(slot.options.map(o => o.label).every(l => !/^(Arcane|Divine|Occult|Primal)$/.test(l))).toBe(true);
        const en_ = getFeatPlanChoices(withFeat('eldritch-archer-dedication', ['arcane']), labels('en')).find(s => s.id === 'feat-0-tradition')!;
        expect(en_.options.find(o => o.value === 'arcane')?.label).toBe('Arcane');
    });
});

describe('Lore names', () => {
    it('"One Terrain Lore" (Scout) has an Italian name', () => {
        expect(getLoreNameIt('One Terrain Lore')).toBe('Sapienza (Un Terreno)');
        expect(getLoreNameIt('Politics Lore')).toBe('Sapienza (Politica)');
    });
    it('the plan row of an Additional Lore shows the Lore name, not the raw typed word', () => {
        const rows = (language: 'en' | 'it', value: string) => {
            const ch = recalculateCharacter(withFeat('additional-lore', [value], { level: 2 }));
            return buildLevelSections({
                character: ch, ...labels(language), choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
                backgroundName: '', heritageName: '', selectedAncestry: ancestries.find(a => a.id === ch.ancestryId),
                selectedBackground: backgrounds.find(b => b.id === ch.backgroundId), selectedClass: classes.find(c => c.id === ch.classId),
                onOpenSelection: () => {}, openChoiceModal: () => {},
            }).flatMap(s => s.choices).find(c => c.id === 'feat-0-lore')?.value;
        };
        expect(rows('it', 'Politics')).toBe('Sapienza (Politica)');
        expect(rows('en', 'Politics')).toBe('Politics Lore');
        expect(rows('it', 'warfare')).toBe('Sapienza (Guerra)');
    });
});

describe('Hand-built choices (featChoiceParsing) are localized in the plan', () => {
    const slots = (featId: string, choices: string[], language: 'en' | 'it', extra: Partial<Character> = {}) =>
        getFeatPlanChoices(withFeat(featId, choices, extra), labels(language));
    it('Favored Terrain (Ranger): prompt and the nine terrains in Italian, the stored value stays the English slug', () => {
        const it_ = slots('favored-terrain', [], 'it').find(s => s.id === 'feat-0-terrain')!;
        expect(it_.prompt).toBe(italian['ranger.terrain.title']);
        expect(it_.options.map(o => o.value).sort()).toEqual(['aquatic', 'arctic', 'desert', 'forest', 'mountain', 'plains', 'sky', 'swamp', 'underground']);
        expect(it_.options.map(o => o.label)).toEqual(['Acquatico', 'Artico', 'Cielo', 'Deserto', 'Foresta', 'Montagna', 'Palude', 'Pianura', 'Sotterraneo']);
        const en_ = slots('favored-terrain', ['swamp'], 'en').find(s => s.id === 'feat-0-terrain')!;
        expect(en_.prompt).toBe('Favored terrain');
        expect(en_.options.find(o => o.value === 'swamp')?.label).toBe('Swamp');
        const picked = slots('favored-terrain', ['swamp'], 'it').find(s => s.id === 'feat-0-terrain')!;
        expect(picked.value).toBe('swamp');
        expect(picked.options.find(o => o.value === picked.value)?.label).toBe('Palude');
    });
    it('every Ranger terrain option has an IT and EN name', () => {
        for (const v of FAVORED_TERRAINS) { expect(italian[`ranger.terrain.${v}`], v).toBeTruthy(); expect(en[`ranger.terrain.${v}`], v).toBeTruthy(); }
    });
    it('Warden spell options (Initiate Warden): prompt and spell names follow the language', () => {
        // Con isolate:false la cache di getSpells() puo' essere stata costruita da un altro file prima del caricamento delle
        // traduzioni (nameIt vuoto): il nome IT si risolve quindi dal dizionario, non dal campo nameIt dell'entita' in cache.
        const itNameOf = (entity: { name: string; nameIt?: string }) => getContentNameIt('spell', entity.name) ?? entity.nameIt ?? entity.name;
        const itLabels: PlanChoiceLabels = { ...labels('it'), getName: itNameOf };
        const expectedIt = getContentNameIt('spell', 'Heal Companion');
        expect(expectedIt, 'Heal Companion must have an Italian spell name').toBeTruthy();
        const slot = getFeatPlanChoices(withFeat('initiate-warden', []), itLabels).find(s => s.options.some(o => o.value === 'Heal Companion'))!;
        expect(slot, 'warden slot').toBeDefined();
        expect(slot.prompt).toBe(italian['featChoice.wardenSpell']);
        const enSlot = slots('initiate-warden', [], 'en').find(s => s.options.some(o => o.value === 'Heal Companion'))!;
        expect(enSlot.options.find(o => o.value === 'Heal Companion')?.label).toBe('Heal Companion');
        expect(slot.options.find(o => o.value === 'Heal Companion')?.label).toBe(expectedIt);
        expect(expectedIt).not.toBe('Heal Companion');
    });
});

describe('E13b-J: nomi di domini e cause in italiano', () => {
    it('Domain Initiate: il dominio scelto e le opzioni usano il nome IT (EN invariato)', () => {
        const base = withFeat('domain-initiate', ['healing'], { classId: getClassIdByName('Cleric')!, level: 4 });
        const slot = (language: 'en' | 'it') => getFeatPlanChoices(base, labels(language)).find(s => s.id.startsWith('feat-0'))!;
        const itSlot = slot('it');
        expect(itSlot.options.find(o => o.value === 'healing')?.label).toBe('Guarigione');
        expect(slot('en').options.find(o => o.value === 'healing')?.label).toBe('Healing');
    });
    it('cause del Campione: nomi IT coerenti con championReactionSystem', async () => {
        const { getSpecializationsForClass } = await import('../data/classSpecializations');
        const cause = getSpecializationsForClass(getClassIdByName('Champion')!)[0];
        expect(cause.options.map(o => o.nameIt)).toEqual(['Giustizia', 'Liberazione', 'Redenzione', 'Dissacrazione', 'Obbedienza', 'Grandiosità', 'Iniquità']);
    });
});

describe('SR16b: arma mentale del Mind Smith, titoli ed etichette localizzati', () => {
    const slots = (language: 'en' | 'it') => getFeatPlanChoices(withFeat('mind-smith-dedication', ['d8', 'slashing']), labels(language));
    const find = (language: 'en' | 'it', flag: string) => slots(language).find(s => s.id.endsWith(`-${flag}`))!;
    // SR18: il tipo di danno giornaliero non è più una scelta del talento (sta nel pannello situazionale)
    it('il titolo della forma: IT in italiano, EN in inglese; il tipo di danno non è più uno slot', () => {
        expect(find('it', 'mindWeaponShape').prompt).toBe("Forma dell'arma mentale");
        expect(find('en', 'mindWeaponShape').prompt).toBe('Mind weapon shape');
        expect(slots('it').some(s => s.id.endsWith('-mindWeaponDamage'))).toBe(false);
    });
    it('etichette EN e IT complete per le 4 forme', () => {
        expect(find('en', 'mindWeaponShape').options.map(o => o.label)).toEqual(['One hand, 1d4, agile, finesse', 'One hand, 1d6, finesse', 'One hand, 1d8', 'Two hands, 1d10, reach']);
        expect(find('it', 'mindWeaponShape').options.map(o => o.label)).toEqual(['Una mano, 1d4, agile e accurata', 'Una mano, 1d6, accurata', 'Una mano, 1d8', 'Due mani, 1d10, portata']);
    });
});

describe('Animal Shape: la forma scelta una volta per sempre, nel piano', () => {
    const slot = (language: 'en' | 'it', choices: string[] = []) =>
        getFeatPlanChoices(withFeat('animal-shape', choices, { level: 17 }), labels(language)).find(s => s.id.endsWith('-animalShapeForm'));
    it('scelta in sospeso con titolo e quattro opzioni localizzati', () => {
        expect(slot('it')?.prompt).toBe('Assumere Forma Animale: incantesimo di forma (scelta definitiva)');
        expect(slot('en')?.prompt).toBe('Animal Shape: form spell (permanent choice)');
        expect(slot('it')!.options.map(o => o.label)).toEqual(['Forma di Animale', 'Forma di Dinosauro', 'Forma di Insetto', 'Forma Volante']);
        expect(slot('en')!.options.map(o => o.label)).toEqual(['Aerial Form', 'Animal Form', 'Dinosaur Form', 'Insect Form']);
        // in italiano l'ordine è quello dei nomi italiani, i valori salvati restano gli stessi
        expect(slot('it')!.options.map(o => o.value)).toEqual(['animal-form', 'dinosaur-form', 'insect-form', 'aerial-form']);
    });
});

describe('SR18: Mental Forge, titoli ed etichette dei due tratti', () => {
    const slots = (language: 'en' | 'it') => getFeatPlanChoices(withFeat('mental-forge', ['grapple', 'trip']), labels(language));
    const find = (language: 'en' | 'it', flag: string) => slots(language).find(s => s.id.endsWith(`-${flag}`))!;
    it('due slot con titolo localizzato', () => {
        expect(find('it', 'mentalForgeTrait1').prompt).toBe("Forgia Mentale: primo tratto dell'arma");
        expect(find('it', 'mentalForgeTrait2').prompt).toBe("Forgia Mentale: secondo tratto dell'arma");
        expect(find('en', 'mentalForgeTrait1').prompt).toBe('Mental Forge: first weapon trait');
        expect(find('en', 'mentalForgeTrait2').prompt).toBe('Mental Forge: second weapon trait');
    });
    it('cinque opzioni, EN e IT (modulare è un tratto solo); lo slot 2 non ripete lo slot 1', () => {
        expect(find('en', 'mentalForgeTrait1').options.map(o => o.label)).toEqual(['Grapple', 'Modular', 'Nonlethal', 'Shove', 'Trip']);
        // le opzioni dello slot 2 escludono il valore scelto nello slot 1 (grapple)
        expect(find('it', 'mentalForgeTrait2').options.map(o => o.label)).toEqual(['Modulare', 'Non letale', 'Sbilanciare', 'Spingere']);
    });
});
