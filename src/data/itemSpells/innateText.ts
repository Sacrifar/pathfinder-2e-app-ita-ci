import { plain } from './activationText';
import type { InnateTradition } from '../innateSpellSources';

/** An innate spell of an item, with the tradition its text gives (Magical Medal gives none) */
export interface ItemInnateCast { tradition?: InnateTradition }

const TRADITION = '(arcane|divine|occult|primal)';
/** «an arcane innate spell», «an innate occult spell», «an innate 3rd-rank occult spell» */
const INNATE_OF = new RegExp(`\\b${TRADITION} innate\\b|\\binnate (?:\\d+(?:st|nd|rd|th)-rank )?${TRADITION}\\b`, 'i');

/**
 * Does the item's description call this spell innate? The rule is the text, not a list of items: the sentence that names the spell says «innate»
 * («you can cast the Vitality Lash cantrip as an innate divine spell»). A spell of an Activate entry of the same item (Messenger's Ring: Animal
 * Messenger) is in another sentence and stays a casting of the item.
 */
export function readInnateCast(description: string, spellName: string): ItemInnateCast | undefined {
    const name = new RegExp(`\\b${spellName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    const sentence = plain(description).split(/(?<=[.!?])\s/).find(s => /\binnate\b/i.test(s) && name.test(s));
    if (!sentence) return undefined;
    const match = INNATE_OF.exec(sentence);
    const tradition = (match?.[1] ?? match?.[2])?.toLowerCase() as InnateTradition | undefined;
    return tradition ? { tradition } : {};
}
