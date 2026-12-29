/**
 * Order of the options of a choice menu in Italian. Data lists are often alphabetical by their ENGLISH name (spells, class features,
 * skills, domains, damage types): shown in Italian they look shuffled, so those are sorted again by the shown name. Lists in a rules order
 * (ranks, sizes, weapon configurations) are not alphabetical in English and stay as they are. Display only: saved values and defaults do
 * not change.
 */
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import { englishOptionText } from './englishOptionText';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';

/**
 * The English names an option can be listed by. A Foundry id is read from the feat or spell itself (two of them can share the Italian
 * name); for any other value, what the producer recorded for the shown text: one Italian word can stand for several English ones
 * («Sapienza»: Lore, the Lore mystery), so all of them are kept.
 */
function englishKeys(value: string, recorded: Set<string> | undefined): string[] {
    const byId = /^[A-Za-z0-9]{16}$/.test(value) ? (getFeatById(value) ?? getSpellById(value))?.name : undefined;
    if (byId) return [byId];
    if (recorded?.size) return [...recorded];
    return [(getFeatById(value) ?? getSpellBySlug(value))?.name
        ?? (value.split('.').filter(part => part !== 'Label' && part !== 'Name').pop() ?? value).replace(/-/g, ' ')];
}

/** AC and the saves have their rules order, which happens to be alphabetical in English */
const DEFENSES = new Set(['ac', 'armor class', 'fortitude', 'reflex', 'will']);
/**
 * «None», «No», «No Adjustment»: not a name among the others, it closes the list. Only these: «No Escape» and «No Cause for Alarm» are
 * names like any other.
 */
export const isNoChoice = (english: string): boolean => /^(none\b|no$|no (adjustment|weapon designated)$)/i.test(english);

const compareEn = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base' });

/**
 * True when the list is alphabetical in English, taking for each option a name that fits after the one before. Under three names
 * (the «none» entries do not count) it says nothing.
 */
function inEnglishOrder(options: string[][]): boolean {
    const names = options.filter(keys => !keys.some(isNoChoice));
    if (names.length < 3) return false;
    // Dice, reach and the like: a rules list, alphabetical by chance
    if (names.every(keys => keys.some(key => DEFENSES.has(key.toLowerCase()))) || names.some(keys => keys.some(key => /\d/.test(key)))) return false;
    let previous = '';
    for (const keys of names) {
        const next = [...keys].sort(compareEn).find(key => compareEn(previous, key) <= 0);
        if (next === undefined) return false;
        previous = next;
    }
    return true;
}

function sortByShownName<T extends { label: string }>(options: T[], isNone: (option: T) => boolean): T[] {
    return [...options].sort((a, b) => Number(isNone(a)) - Number(isNone(b)) || a.label.localeCompare(b.label, 'it', { sensitivity: 'base' }));
}

// Recognize progressions by their stored values, even when only two choices remain or the labels are translated.
const RULE_VALUES = new Set([
    ...DEFENSES, 'fort', 'ref', 'perception',
    'untrained', 'trained', 'expert', 'master', 'legendary',
    'tiny', 'sm', 'small', 'med', 'medium', 'lg', 'large', 'huge', 'grg', 'gargantuan',
    'unarmored', 'light', 'heavy', 'simple', 'martial', 'advanced',
    'str', 'dex', 'con', 'int', 'wis', 'cha',
]);

/** Shared by the inline dropdown, the dialog and its suggestions. Decide before filtering, independently of the saved pick. */
export function planOptionsForDisplay({ options, preserveOptionOrder }: PlanChoice, language: string, t: PlanChoiceLabels['t']): PlanChoice['options'] {
    if (options.length < 2) return options;
    const noneLabels = new Set([t('featChoice.noneOption'), t('common.none'), t('designated.none')]);
    const entries: PlanChoice['options'] = [];
    const none: PlanChoice['options'] = [];
    for (const option of options) {
        const key = String(option.value).replace(/[-_]/g, ' ');
        if (noneLabels.has(option.label) || isNoChoice(option.label) || isNoChoice(key)) none.push(option);
        else entries.push(option);
    }
    const ruleOrder = preserveOptionOrder || entries.every(({ value, label }) => {
        const key = String(value).toLowerCase().replace(/^system\.(?:saves\.)?(.+)\.rank$/, '$1');
        return RULE_VALUES.has(key) || /^(?:\d*d)?\d+$/.test(key) || /\b\d*d\d+\b/i.test(label);
    });
    if (!ruleOrder) {
        const collator = new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
        entries.sort((a, b) => collator.compare(a.label, b.label));
    }
    return entries.concat(none);
}

/** A menu built outside the plan producers: sorted by the shown name when `english` (same order) is alphabetical */
export function inShownOrder<T extends { value: string; label: string }>(options: T[], english: string[], language: string): T[] {
    if (language !== 'it' || !inEnglishOrder(english.map(name => [name]))) return options;
    const none = new Set(options.filter((_, i) => isNoChoice(english[i])).map(o => o.value));
    return sortByShownName(options, o => none.has(o.value));
}

/**
 * For a plan producer: `labels` to build the boxes with (they remember the English names behind every text they give) and `order` to
 * apply to the finished boxes.
 */
export function recordEnglishNames(labels: PlanChoiceLabels): {
    labels: PlanChoiceLabels;
    /** For a text the producer did not get from `labels`: its English name */
    note: (shown: string, englishName: string | undefined) => void;
    order: (slots: PlanChoice[]) => PlanChoice[];
} {
    if (labels.language !== 'it' || labels.dataOrder) return { labels, note: () => undefined, order: slots => slots };
    const english = new Map<string, Set<string>>();
    const note = (shown: string, englishName: string | undefined) => {
        if (!englishName || /^(PF2E|SPELL_SLUG)\b|^__/.test(englishName)) return;
        const known = english.get(shown);
        if (known) known.add(englishName);
        else english.set(shown, new Set([englishName]));
    };
    const tracked: PlanChoiceLabels = {
        ...labels,
        getName: entity => {
            const shown = labels.getName(entity);
            note(shown, entity.name);
            return shown;
        },
        t: key => {
            const shown = labels.t(key);
            if (shown !== key) note(shown, englishOptionText(key));
            return shown;
        },
    };
    const order = (slots: PlanChoice[]) => slots.map(slot => {
        if (slot.preserveOptionOrder) return slot;
        // Old or damaged saves can leave a number among the values
        const keys = slot.options.map(o => englishKeys(String(o.value), english.get(o.label)));
        // The saved value may have been put first though no longer listed: then the rest says how the list is ordered. The answer must
        // not depend on what is picked, or choosing would reshuffle the menu.
        const byName = inEnglishOrder(keys) || (slot.value !== '' && slot.options[0]?.value === slot.value && inEnglishOrder(keys.slice(1)));
        if (!byName) return slot;
        const none = new Set(slot.options.filter((_, i) => keys[i].some(isNoChoice)).map(o => o.value));
        return { ...slot, options: sortByShownName(slot.options, o => none.has(o.value)) };
    });
    return { labels: tracked, note, order };
}
