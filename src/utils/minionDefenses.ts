/**
 * Resistances, weaknesses and immunities the effects give to a minion, and how they join its own: for the same type
 * only the highest applies, as on the character's sheet. `minionModifiers.ts` reads them from the rules of the cards.
 */
import { localizeDefenseType } from './defenseTypeLabel';

export interface MinionDefense {
    type: string;
    value?: number;
    exceptions?: string[];
    /** Only against some sources (Oath of the Defender): written on the card, never in the always-on lines */
    situational?: boolean;
}

export interface MinionDefenses {
    resistances: MinionDefense[];
    weaknesses: MinionDefense[];
    immunities: MinionDefense[];
}

/** A defense the minion has on its own, with the text its card already writes for it */
export interface OwnDefense {
    type: string;
    value?: number;
    text: string;
}

type Translate = (key: string) => string;

export const noDefenses = (): MinionDefenses => ({ resistances: [], weaknesses: [], immunities: [] });

export const hasDefenses = (d: MinionDefenses): boolean => d.resistances.length + d.weaknesses.length + d.immunities.length > 0;

/** A resistance written as «fire 5» (companion, eidolon, statblock), with the text its card shows */
export function parseOwnResistance(raw: string, text: string = raw): OwnDefense {
    const match = /^(.*?)\s+(\d+)(?:\s*\(.*\))?$/.exec(raw);
    return match ? { type: match[1].toLowerCase(), value: Number(match[2]), text } : { type: raw.toLowerCase(), text };
}

/** One entry per type, the highest one: what several cards give together */
export function highestDefenses(list: readonly MinionDefense[]): MinionDefense[] {
    const best = new Map<string, MinionDefense>();
    for (const entry of list) {
        if (entry.situational) continue;
        const current = best.get(entry.type);
        if (!current || (entry.value ?? 0) > (current.value ?? 0)) best.set(entry.type, entry);
    }
    return [...best.values()];
}

/** Statblocks write «all damage», the rules «all-damage»: the same type */
const sameType = (a: string, b: string): boolean => a.replace(/[\s_]+/g, '-') === b.replace(/[\s_]+/g, '-');

/** The minion's own texts and the given ones: an own entry gives way only to a higher one of its type */
export function mergeDefenses(own: readonly OwnDefense[], gained: readonly MinionDefense[], textOf: (entry: MinionDefense) => string): string[] {
    const wins = (entry: MinionDefense) => !own.some(o => sameType(o.type, entry.type) && (o.value ?? 0) >= (entry.value ?? 0));
    const won = highestDefenses(gained).filter(wins);
    return [...own.filter(o => !won.some(entry => sameType(o.type, entry.type))).map(o => o.text), ...won.map(textOf)];
}

/** «fuoco 10», «fisico 4 (eccetto adamantino)» */
export function defenseText(entry: MinionDefense, t: Translate, language: string): string {
    const label = (type: string) => localizeDefenseType(type, t, language).toLocaleLowerCase(language);
    const except = entry.exceptions?.length ? ` (${t('defense.except')} ${entry.exceptions.map(label).join(', ')})` : '';
    return `${label(entry.type)}${entry.value ? ` ${entry.value}` : ''}${except}`;
}

/** The lines of a card: «Resistenza fuoco 10», «Debolezza freddo 5», «Immune: sonno» */
export function cardDefenseLines(d: MinionDefenses, t: Translate, language: string): string[] {
    // Two rules of one effect can say the same line (the picks of Chromatic Armor)
    return [...new Set([
        ...d.resistances.map(entry => `${t('buff.resistanceLabel')} ${defenseText(entry, t, language)}`),
        ...d.weaknesses.map(entry => `${t('defense.weakness')} ${defenseText(entry, t, language)}`),
        ...d.immunities.map(entry => `${t('defense.immunityTo')} ${defenseText(entry, t, language)}`),
    ])];
}

/** The same, on a free text of a statblock («fire 5, physical 3 (except adamantine)»), in its own English form */
export function mergeStatblockDefenses(text: string | undefined, gained: readonly MinionDefense[]): string | undefined {
    if (gained.length === 0) return text;
    const own = (text ?? '').split(/,(?![^()]*\))/).map(part => part.trim()).filter(Boolean).map(part => parseOwnResistance(part));
    const words = (type: string) => type.replace(/-/g, ' ');
    return mergeDefenses(own, gained, entry =>
        `${words(entry.type)}${entry.value ? ` ${entry.value}` : ''}${entry.exceptions?.length ? ` (except ${entry.exceptions.map(words).join(', ')})` : ''}`).join(', ');
}
