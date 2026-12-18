/**
 * «Custom damage type» field of the weapon options: free text, but Strike, card and dice compare the canonical English slug. A damage
 * type named in either language is stored as that slug and shown back in the UI language; any other text is stored and shown as typed.
 * The Strike reads the stored value through `strikeDamageType` (data/damageTypes.ts), which also understands older saves.
 */

import { DAMAGE_TYPE_IT_MAP, OTHER_DAMAGE_TYPE_IT, damageTypeSlugOfWord } from '../data/damageTypes';

/** What the field saves: the canonical slug when the text names a damage type, else the text as typed; blank = no custom type */
export function customDamageTypeFromText(text: string): string | undefined {
    if (!text.trim()) return undefined;
    return damageTypeSlugOfWord(text) ?? text;
}

/** What the field shows for a saved value: the type it names in the UI language, anything else as saved */
export function customDamageTypeText(stored: string | undefined, language: string): string {
    if (!stored) return '';
    const slug = damageTypeSlugOfWord(stored);
    if (!slug) return stored;
    return language === 'it' ? DAMAGE_TYPE_IT_MAP[slug] ?? OTHER_DAMAGE_TYPE_IT[slug] ?? slug : slug;
}
