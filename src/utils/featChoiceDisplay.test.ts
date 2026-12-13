import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatChoiceDisplayLabels, fallbackFeatChoiceLabel } from './featChoiceDisplay';
import { DRAGON_TYPES } from './dragonDisciple';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

function withFeat(featId: string, choices: string[], choiceMap?: Record<string, string>): Character {
    return {
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12,
        feats: [{ featId, level: 2, source: 'class' as const, choices, ...(choiceMap ? { choiceMap } : {}) }],
    };
}

describe('Feats tab choice labels', () => {
    it('Eldritch Researcher: object choice shown as the localized skill, stored value untouched', () => {
        const json = '{"name":"occultism","value":"occultism"}';
        const character = withFeat('eldritch-researcher-dedication', [json], { 'eldritch-researcher-dedication_eldritch_0': json });
        const before = structuredClone(character);
        expect(getFeatChoiceDisplayLabels(character, labels('it')).get(0)).toEqual(['Occultismo']);
        expect(getFeatChoiceDisplayLabels(character, labels('en')).get(0)).toEqual(['Occultism']);
        expect(character).toEqual(before);
        const slot = getFeatPlanChoices(character, labels('it')).find(s => s.id === 'feat-0-eldritch')!;
        expect(slot.options.map(o => o.label)).toEqual(['Arcano', 'Occultismo']);
    });

    it('Spellmaster\'s Resilience: tradition trait is localized in plan and Feats tab', () => {
        const character = withFeat('dWkf6LhYBfBkeyOA', ['arcane']);
        const slot = getFeatPlanChoices(character, labels('it')).find(s => s.parentId === 'feat-0')!;
        expect(slot.options.map(o => o.label)).toContain('Arcano');
        expect(slot.options.some(o => o.label.startsWith('Trait'))).toBe(false);
        expect(getFeatChoiceDisplayLabels(character, labels('it')).get(0)).toEqual(['Arcano']);
        expect(getFeatChoiceDisplayLabels(character, labels('en')).get(0)).toEqual(['Arcane']);
    });

    it('Red Mantis Assassin: rank and sanctification options read in Italian', () => {
        const character = withFeat('red-mantis-assassin-dedication', ['1', 'unholy']);
        const slots = getFeatPlanChoices(character, labels('it')).filter(s => s.parentId === 'feat-0');
        const sanct = slots.find(s => s.options.some(o => o.value === 'none'))!;
        expect(sanct.options.map(o => o.label)).toEqual(['Empio', 'Nessuna']);
        expect(getFeatChoiceDisplayLabels(character, labels('it')).get(0)).toEqual(['Furtività: Addestrato', 'Empio']);
    });

    it('fallback never prints raw lowercase tokens', () => {
        expect(fallbackFeatChoiceLabel('acid', labels('it'))).toBe('Acido');
        expect(fallbackFeatChoiceLabel('diplomacy', labels('it'))).toBe('Diplomazia');
        expect(fallbackFeatChoiceLabel('enigma', labels('en'))).toBe('Enigma');
        expect(fallbackFeatChoiceLabel('{"name":"arcana","value":"arcana"}', labels('it'))).toBe('Arcano');
    });
});

describe('Dragon Disciple dragon types', () => {
    it('cover every dragon of the Dedication ChoiceSet with the same damage type', () => {
        const feat = getFeatById('dragon-disciple-dedication')!;
        const rule = (feat.rules as Array<{ key: string; choices?: Array<{ label: string; value: string }> }>).find(r => r.key === 'ChoiceSet')!;
        for (const c of rule.choices!) {
            const dragon = DRAGON_TYPES[c.label.replace('PF2E.Dragon.', '').toLowerCase()];
            expect(dragon, c.label).toBeDefined();
            expect(dragon.damageType).toBe(c.value);
        }
        expect(DRAGON_TYPES.adamantine.nameIt).toBe('Adamantino');
    });
});

describe('spell ChoiceSets listed by slug (Arcane Tattoos, Dragon Spit...)', () => {
    const featOptions = (featId: string, language: 'en' | 'it') => {
        const feat = getFeatById(featId)!;
        const character: Character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
            feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'ancestry' as const }],
        };
        return getFeatPlanChoices(character, labels(language)).flatMap(slot => slot.options);
    };

    it('Arcane Tattoos offers the spell names, not the slugs', () => {
        const options = featOptions('arcane-tattoos', 'en');
        expect(options.map(o => o.value)).toEqual(['shield', 'tangle-vine', 'daze', 'electric-arc', 'ghost-sound', 'void-warp', 'sigil']);
        expect(options.map(o => o.label)).toEqual(['Shield', 'Tangle Vine', 'Daze', 'Electric Arc', 'Ghost Sound', 'Void Warp', 'Sigil']);
    });

    it('uses the Italian name of the spell when it has one', () => {
        const options = featOptions('arcane-tattoos', 'it');
        const shield = getSpellBySlug('shield')!;
        expect(options[0].label).toBe(shield.nameIt || shield.name);
        expect(options.every(o => o.label !== o.value || o.value === 'sigil' || o.value === 'daze')).toBe(true);
    });

    it('every other slug-listed spell feat resolves its options to spell names', () => {
        for (const featId of ['dragon-spit', 'hag-magic', 'celestial-magic', 'fiendish-magic', 'methodical-magic', 'parallel-breakthrough', 'born-of-elements']) {
            if (!getFeatById(featId)) continue;
            for (const option of featOptions(featId, 'en')) {
                const spell = getSpellById(option.value) ?? getSpellBySlug(option.value);
                // a slug without spell in the data still reads as a name
                expect(option.label, `${featId}: ${option.value}`).toBe(spell ? spell.name : option.value.split(/[-\s]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
            }
        }
    });
});
