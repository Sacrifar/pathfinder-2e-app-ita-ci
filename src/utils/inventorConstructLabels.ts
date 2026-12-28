/**
 * Names of the Inventor's construct companion in the two languages (utils/inventorConstruct.ts keeps the rules in English): one table for the
 * card in the Inventor window and for the printed sheet (utils/printCompanions.ts).
 */

import { skills as skillDefinitions } from '../data/skills';
import { getLoreNameFromId, getLoreNameIt } from '../data/translations';
import { runeDamageTypeLabel } from './runeLabels';
import { monsterDefenseTextIt } from './monsterTextIt';
import { defenseText, mergeDefenses, type MinionDefense, type OwnDefense } from './minionDefenses';

/** Italian text of the construct's senses */
export const CONSTRUCT_SENSE_IT: Record<string, string> = {
    'precise vision': 'vista precisa', 'imprecise hearing': 'udito impreciso', 'vague touch': 'tatto vago',
    'low-light vision': 'visione crepuscolare', darkvision: 'scurovisione', 'imprecise tremorsense 30 ft': 'percezione tellurica imprecisa 9 m',
};

/** The construct's stage («prototype»…) as in the names of the companion feats («Compagno Prototipo», «Compagno Costrutto Avanzato») */
export const CONSTRUCT_STAGE_IT: Record<string, string> = { prototype: 'prototipo', advanced: 'avanzato', incredible: 'incredibile', paragon: 'paragon' };

export const CONSTRUCT_ATTACK_IT: Record<string, string> = { Slam: 'Schianto', Blade: 'Lama', Spike: 'Spunzone', Launcher: 'Lanciatore' };

export const CONSTRUCT_COMPANION_NAME = { name: 'Construct companion', nameIt: 'Compagno costrutto' };

/** A resistance of the construct as written in the Inventor window and on the card */
export function constructResistanceText(resistance: { type: string; value: number }, t: (key: string) => string): string {
    const value = String(resistance.value);
    if (resistance.type === 'all') return t('invConstruct.resistance').replace('{value}', value);
    if (resistance.type === 'environmental') return t('invConstruct.resistanceEnvironmental').replace('{value}', value);
    return t('invConstruct.resistanceType').replace('{value}', value).replace('{type}', runeDamageTypeLabel(t, resistance.type));
}

/** The construct's own resistances as `mergeDefenses` wants them: its «all» is the rules' «all-damage» */
export const ownConstructResistances = (list: readonly { type: string; value: number }[], t: (key: string) => string): OwnDefense[] =>
    list.map(r => ({ type: r.type === 'all' ? 'all-damage' : r.type, value: r.value, text: constructResistanceText(r, t) }));

/** The construct's immunities with those the effects give, each once; its own with the names of the creatures' statblocks */
export function constructImmunityTexts(own: readonly string[], gained: readonly MinionDefense[], t: (key: string) => string, language: string): string[] {
    const mine = own.map(word => ({ type: word, text: language === 'it' ? monsterDefenseTextIt(word).toLocaleLowerCase(language) : word }));
    return mergeDefenses(mine, gained, entry => defenseText(entry, t, language));
}

/** The box of an armor rune bonus that holds only in a situation */
export function constructRuneSituationText(situation: { kind: string; value: number; dc?: number }, rune: string, t: (key: string) => string): string {
    return t(`invConstruct.runeSituation.${situation.kind}`)
        .replace('{rune}', rune).replace('{value}', String(situation.value)).replace('{dc}', String(situation.dc ?? ''));
}

/** A skill of the construct in the sheet language: the core ones, and the character's Lore skills (name or `x-lore` id) */
export function constructSkillName(name: string, language: string): string {
    if (language !== 'it') return name.endsWith('-lore') ? getLoreNameFromId(name) : name;
    return skillDefinitions.find(s => s.name === name)?.nameIt ?? getLoreNameIt(name.endsWith('-lore') ? getLoreNameFromId(name) : name) ?? name;
}
