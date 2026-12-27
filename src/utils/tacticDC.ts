import type { Character } from '../types/character';
import { getClasses } from '../data/pf2e-loader';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getClassDC } from './sheetStats';
import { TACTIC_USE, getTacticNumbers } from './tacticUse';

/** Le righe di una tattica con i numeri del personaggio (carta del pannello e stampa): TS contro la CD, valori legati al livello */
export function getTacticLines(character: Character, name: string, t: (key: string) => string): string[] {
    const use = TACTIC_USE[name];
    const dc = use?.saves ? getTacticDC(character) : undefined;
    const save = dc === undefined ? [] : [t(use!.basic ? 'tactics.use.basicDc' : 'tactics.use.dc')
        .replace('{dc}', String(dc))
        .replace('{save}', use!.saves!.map(s => t(`saves.${s}`)).join(' / '))];
    // «up to 25 feet horizontally or 15 feet vertically... 40 / 25 if you have legendary proficiency in Warfare Lore»
    const lore = name === 'Take the High Ground' ? character.skills.find(s => s.name.toLowerCase() === 'warfare lore')?.proficiency : undefined;
    const leap = name !== 'Take the High Ground' ? [] : [t(lore === 'legendary' ? 'tactics.use.leapLegendary' : 'tactics.use.leap')];
    return [...save, ...leap, ...getTacticNumbers(character, name).map(({ key, n }) => t(key).replace('{n}', String(n)))];
}

/** La CD di classe da Comandante, con le penalità delle condizioni: quella della classe (anche seconda) o quella della Dedizione */
export function getTacticDC(character: Character): number | undefined {
    // getClassDC reads only the name and the key ability, which the loaded class has
    const ownClass = getClasses().find(c => c.id === character.classId) as Parameters<typeof getClassDC>[1];
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    return getClassDC(character, ownClass, penalties).find(dc => dc.classType.toLowerCase() === 'commander')?.value;
}
