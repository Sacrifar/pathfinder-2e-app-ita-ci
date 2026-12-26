import { backgrounds } from '../data';
import { loreSubtypeTranslations, getLoreNameIt } from '../data/translations';
import { normalizeLoreName } from './ancestryBackgroundEffects';

/** Subtype keys of loreSubtypeTranslations that are not Lore skills to offer (placeholder, generic, misspelling). */
const EXCLUDED_SUBTYPES = new Set(['one terrain', 'general', 'gladatorial']);

let cache: string[] | undefined;

/**
 * Lore skills known to the game data, normalised ("Sailing Lore") and deduplicated, sorted A-Z:
 * the Lore subtypes the app already translates plus the Lore skills named by backgrounds.
 * Only names already present in the data: nothing is invented.
 */
export function getKnownLoreNames(): string[] {
    if (cache) return cache;
    const byKey = new Map<string, string>();
    const add = (raw: string | undefined) => {
        if (!raw) return;
        const name = normalizeLoreName(raw);
        const subject = name.replace(/\s*lore$/i, '').trim().toLowerCase();
        if (!subject || EXCLUDED_SUBTYPES.has(subject)) return;
        if (!byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
    };
    Object.keys(loreSubtypeTranslations).forEach(add);
    for (const bg of backgrounds as Array<{ trainedLore?: string; loreOptions?: string[] }>) {
        add(bg.trainedLore);
        bg.loreOptions?.forEach(add);
    }
    cache = [...byKey.values()].sort((a, b) => a.localeCompare(b));
    return cache;
}

/**
 * A Lore name as saved on the sheet, shown to the player (plan and print): unchanged in English, apart from «Lore: X», which is the
 * row "X Lore"; in Italian translated, also when saved without the word «Lore» ("Warfare" -> "Sapienza (Guerra)"), with the
 * capital kept on a subject the app does not know.
 */
export function savedLoreLabel(name: string, language: string): string {
    const row = /^\s*(?:lore|sapienza|conoscenza)\s*[:(]/i.test(name) ? normalizeLoreName(name) || name : name;
    if (language !== 'it') return row;
    const full = /\slore$/i.test(row) ? row : normalizeLoreName(row);
    return getLoreNameIt(full.charAt(0).toUpperCase() + full.slice(1)) ?? row;
}

/** Localised label of a Lore skill name ("Scribing Lore" -> "Sapienza (Scrittura)" in Italian). */
export function getLoreLabel(name: string, language: string): string {
    return (language === 'it' ? getLoreNameIt(name) : undefined) ?? name;
}
