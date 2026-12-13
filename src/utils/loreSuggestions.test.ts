import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { backgrounds, ancestries } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatPlanChoices } from './featPlanChoices';
import { getLoreSuggestions, backgroundLoreIsTerrain } from './loreSuggestions';
import { normalizeLoreName, backgroundHasFreeLoreChoice } from './ancestryBackgroundEffects';
import type { PlanChoiceLabels } from './planChoiceTypes';

beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});
const scout = (patch: Partial<Character> = {}): Character => {
    const bg = backgrounds.find(b => b.name === 'Scout')!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, backgroundId: bg.id, ...patch } as Character);
};
const slotOf = (ch: Character, language: 'en' | 'it') => getFeaturePlanChoices(ch, labels(language)).find(s => s.id === 'background-lore')!;

describe('Scout terrain Lore: closed list of terrains', () => {
    it('is a closed selection (no free text) limited to terrains, Cavern and Forest included', () => {
        const slot = slotOf(scout(), 'en');
        expect(slot.text).toBe(false);
        const values = slot.options.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['Forest Lore', 'Cavern Lore', 'Desert Lore', 'Ocean Lore', 'Arctic Lore']));
        expect(values).not.toContain('Warfare Lore');
        expect(values.length).toBeLessThan(20);
        expect(slot.prompt).toBe(en['featChoice.grantTerrainLore']);
    });

    it('has no duplicates, distinct Italian labels (Cavern stays) and sorts in the current language', () => {
        for (const language of ['en', 'it'] as const) {
            const options = slotOf(scout(), language).options;
            expect(new Set(options.map(o => o.value)).size).toBe(options.length);
            expect(new Set(options.map(o => o.label.toLowerCase())).size).toBe(options.length);
            const collator = new Intl.Collator(language);
            expect(options.map(o => o.label)).toEqual([...options.map(o => o.label)].sort(collator.compare));
        }
        const it_ = slotOf(scout(), 'it');
        expect(it_.options.find(o => o.value === 'Cavern Lore')?.label).toBe('Conoscenza (Caverne)');
        expect(it_.options.find(o => o.value === 'Forest Lore')?.label).toBe('Conoscenza (Foreste)');
        expect(it_.prompt).toBe(italian['featChoice.grantTerrainLore']);
    });

    it('picking a terrain trains that Lore', () => {
        const slot = slotOf(scout(), 'en');
        const picked = recalculateCharacter(slot.select(scout(), 'Forest Lore'));
        expect(picked.skills.find(s => s.name === 'Forest Lore')?.proficiency).toBe('trained');
    });

    it('a saved short terrain ("Forest") selects its entry and is not changed until confirmed', () => {
        const saved = scout({ backgroundLoreChoice: 'Forest' });
        const slot = slotOf(saved, 'en');
        expect(saved.backgroundLoreChoice).toBe('Forest');
        expect(slot.value).toBe('Forest Lore');
        expect(slot.options.filter(o => o.value === 'Forest Lore')).toHaveLength(1);
        expect(slot.options.some(o => o.value === 'Forest')).toBe(false);
    });

    it('a saved value outside the list (existing character) stays visible as the current value', () => {
        const saved = scout({ backgroundLoreChoice: 'Draghi Maledetti' });
        const slot = slotOf(saved, 'it');
        expect(slot.value).toBe('Draghi Maledetti');
        expect(slot.options.find(o => o.value === slot.value)).toBeDefined();
        expect(saved.skills.find(s => s.name === 'Draghi Maledetti Lore')?.proficiency).toBe('trained');
    });
});

describe('Lore suggestions for the other free Lore choices', () => {
    it('leaves out the Lores the character already has (but not the one this slot stores)', () => {
        const base = scout();
        const withForest = { ...base, skills: [...base.skills, { name: 'Sailing Lore', ability: 'int', proficiency: 'trained' }] } as Character;
        const names = getLoreSuggestions(withForest, 'en').map(l => l.value);
        expect(names).not.toContain('Sailing Lore');
        expect(getLoreSuggestions(withForest, 'en', 'Sailing').map(l => l.value)).toContain('Sailing Lore');
        for (const n of names) expect(normalizeLoreName(n)).toBe(n);
    });
});

describe('Terrain-only vs open Lore backgrounds', () => {
    const named = (name: string): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1, backgroundId: backgrounds.find(b => b.name === name)!.id } as Character);

    it('Free Spirit ("a specific settlement or terrain") keeps free text with terrain + existing Lores as suggestions', () => {
        const slot = slotOf(named('Free Spirit'), 'en');
        expect(slot.text).toBe(true);
        expect(slot.prompt).toBe(en['featChoice.grantLore']);
        const values = slot.options.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['Forest Lore', 'Cavern Lore', 'Warfare Lore']));
        expect(values.length).toBeGreaterThan(100);
    });

    it('Animal Whisperer (terrain only) is a closed terrain list, including the Lores its text names', () => {
        const slot = slotOf(named('Animal Whisperer'), 'en');
        expect(slot.text).toBe(false);
        const values = slot.options.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['Plains Lore', 'Swamp Lore', 'Forest Lore']));
        expect(values).not.toContain('Warfare Lore');
    });

    it('Hermit names Cave Lore: Cave and Cavern both stay selectable with distinct Italian labels', () => {
        const slot = slotOf(named('Hermit'), 'it');
        expect(slot.text).toBe(false);
        const cave = slot.options.find(o => o.value === 'Cave Lore')!;
        const cavern = slot.options.find(o => o.value === 'Cavern Lore')!;
        expect(cave && cavern).toBeTruthy();
        expect(cave.label).not.toBe(cavern.label);
        expect(new Set(slot.options.map(o => o.label.toLowerCase())).size).toBe(slot.options.length);
    });

    it('scan: every free-Lore background that mentions a terrain is closed only when the Lore must be a terrain', () => {
        const closed: string[] = [];
        const open: string[] = [];
        for (const bg of backgrounds) {
            if (!backgroundHasFreeLoreChoice(bg.description, bg.loreOptions)) continue;
            if (!/\bterrain\b/i.test(bg.description ?? '')) continue;
            (backgroundLoreIsTerrain(bg.description) ? closed : open).push(bg.name);
        }
        expect(open).toEqual(['Free Spirit']);
        expect(closed).toEqual(expect.arrayContaining(['Scout', 'Animal Whisperer', 'Bandit', 'Hermit', 'Crown of Chaos', 'Sponsored by a Village', 'Inlander', 'Junker', 'Nomad', 'Tapestry Refugee']));
    });
});

describe('Additional Lore: free text with the existing Lores as suggestions', () => {
    const human = () => ancestries.find(a => a.name === 'Human')!.id;
    const withAdditional = (count = 1): Character => recalculateCharacter({
        ...createEmptyCharacter(), ancestryId: human(), classId: getClassIdByName('Fighter')!, level: 3,
        feats: Array.from({ length: count }, () => ({ featId: 'additional-lore', level: 1, source: 'ancestry', slotType: 'ancestry' }) as CharacterFeat),
    } as Character);
    const loreSlots = (ch: Character, language: 'en' | 'it') => getFeatPlanChoices(ch, labels(language)).filter(s => s.text);

    it('offers Lores and terrains as suggestions while the field stays free text', () => {
        const [slot] = loreSlots(withAdditional(), 'en');
        expect(slot.text).toBe(true);
        expect(slot.prompt).toBe(en['featChoice.loreSubcategory']);
        const values = slot.options.map(o => o.value);
        expect(values).toEqual(expect.arrayContaining(['Warfare Lore', 'Sailing Lore', 'Forest Lore']));
        expect(new Set(values.map(v => v.toLowerCase())).size).toBe(values.length);
        const free = recalculateCharacter(slot.select(withAdditional(), 'Dragon Hunting'));
        expect(free.skills.find(s => s.name === 'Dragon Hunting Lore')?.proficiency).toBeDefined();
    });

    it('localizes the labels in Italian (value stays the English Lore name) and sorts them', () => {
        const [slot] = loreSlots(withAdditional(), 'it');
        expect(slot.options.find(o => o.value === 'Warfare Lore')?.label).toBe('Conoscenza (Guerra)');
        expect(slot.prompt).toBe(italian['featChoice.loreSubcategory']);
        const collator = new Intl.Collator('it');
        expect(slot.options.map(o => o.label)).toEqual([...slot.options.map(o => o.label)].sort(collator.compare));
    });

    it('leaves out the Lores other copies of Additional Lore already name, keeps the slot\'s own', () => {
        const ch = withAdditional(2);
        const [first, second] = loreSlots(ch, 'en');
        const named = first.select(ch, 'Warfare');
        const [firstAfter, secondAfter] = loreSlots(named, 'en');
        expect(secondAfter.options.map(o => o.value)).not.toContain('Warfare Lore');
        expect(firstAfter.options.map(o => o.value)).toContain('Warfare Lore'); // its own pick is not "another copy's"
        expect(firstAfter.value).toBe('Warfare');
        expect(second.options.map(o => o.value)).toContain('Warfare Lore'); // before the first copy named it
        expect(named.feats[0].choices?.[0]).toBe('Warfare');
    });

    it('leaves out a Lore the character already has from elsewhere', () => {
        const ch = withAdditional();
        const owned = { ...ch, skills: [...ch.skills, { name: 'Sailing Lore', ability: 'int', proficiency: 'trained' }] } as Character;
        expect(loreSlots(owned, 'en')[0].options.map(o => o.value)).not.toContain('Sailing Lore');
    });
});
