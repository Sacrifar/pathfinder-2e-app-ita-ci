import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeats } from '../data/pf2e-loader';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

// E11 / QA v5 E MEDIUM: Eagle Knight Dedication grants Additional Lore (Politics Lore). The granted child used to ask for
// an empty "Lore subcategory" that stayed [INCOMPLETE] forever. The Lore is fixed by the dedication; only the
// "already trained in Politics Lore -> a Lore of your choice" case asks the player for something.
beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});
const fighter = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 }) as Character;
const take = (ch: Character, name: string): Character => {
    const f = getFeats().find(x => x.name === name)!;
    return recalculateCharacter(applyFeatSelection(ch, { feat: f, source: 'class', slotType: 'class', level: 2, grantedItems: parseGrantedItems(f) }, 0)!);
};
const DEDICATIONS: Array<[string, string]> = [
    ['Eagle Knight Dedication', 'Politics'],
    ['Gladiator Dedication', 'Gladiatorial'],
    ['Draconic Acolyte Dedication', 'Dragon'],
    ['Golden Legionnaire Dedication', 'Warfare'],
    ['Twilight Talon Dedication', 'Espionage'],
    ['Blackjacket Dedication', 'Warfare'],
    ['Ulfen Guard Dedication', 'Warfare'],
    ['War Mage Dedication', 'Warfare'],
    ['Wylderheart Dedication', 'Demon'],
];

describe('dedications that grant Additional Lore for a fixed Lore', () => {
    it.each(DEDICATIONS)('%s: the granted Additional Lore carries the fixed Lore and asks nothing', (name, lore) => {
        const ch = take(fighter(), name);
        const child = ch.feats.find(f => f.featId === 'additional-lore' && f.source === 'bonus');
        expect(child?.choices?.[0]?.replace(/ Lore$/i, '')).toBe(lore);
        const slots = getFeatPlanChoices(ch, labels('it'));
        const childIndex = ch.feats.indexOf(child!);
        expect(slots.filter(s => s.id.startsWith(`feat-${childIndex}-`))).toEqual([]);
        // The dedication's own free Lore pick is only offered when already trained in that Lore
        expect(slots.filter(s => s.id.startsWith('feat-0-') && /lore/i.test(s.id))).toEqual([]);
        expect(ch.skills.find(s => s.name === `${lore} Lore`)?.proficiency).not.toBe('untrained');
    });

    it('a child saved with an empty Lore (older sheets) still counts as the fixed Lore and asks nothing', () => {
        const ch = take(fighter(), 'Eagle Knight Dedication');
        const stale = recalculateCharacter({ ...ch, feats: ch.feats.map(f => f.featId === 'additional-lore' ? { ...f, choices: [''], choiceMap: undefined } : f) });
        expect(stale.skills.find(s => s.name === 'Politics Lore')?.proficiency).not.toBe('untrained');
        const childIndex = stale.feats.findIndex(f => f.featId === 'additional-lore');
        expect(getFeatPlanChoices(stale, labels('it')).filter(s => s.id.startsWith(`feat-${childIndex}-`))).toEqual([]);
    });

    it('already trained in Politics Lore: the player gets the free Lore pick', () => {
        const base = fighter();
        base.feats = [{ featId: 'additional-lore', level: 1, source: 'general', slotType: 'general', choices: ['Politics'] }];
        const ch = take(base, 'Eagle Knight Dedication');
        const dedicationIndex = ch.feats.findIndex(f => f.slotType === 'class' && f.level === 2 && f.source === 'class');
        const slots = getFeatPlanChoices(ch, labels('it')).filter(s => s.id.startsWith(`feat-${dedicationIndex}-`));
        expect(slots.length).toBeGreaterThan(0);
    });

    it.each(['Commander Dedication'])('%s (Lore without Additional Lore): no pick unless already trained', name => {
        const ch = take(fighter(), name);
        expect(ch.feats.some(f => f.featId === 'additional-lore')).toBe(false);
        const open = getFeatPlanChoices(ch, labels('it')).filter(s => s.id.startsWith('feat-0-') && !s.value);
        expect(open.map(s => s.id)).toEqual([]);
    });
});
