/**
 * Il flag d'attore della scelta dell'esemplare del retaggio Dragonblood (una ChoiceSet `actorFlag`): Traditional Resistances la nomina
 * nel predicato come `{actor|flags.system.dragonblood.tradition}`. Lo leggono le righe del pannello (situationalEffects.ts) e la spunta
 * alternativa del suo AdjustModifier (adjustModifierRules.ts).
 */
import type { Character } from '../types/character';
import { getHeritageById } from '../data/pf2e-loader';
import { storedChoiceSelections } from './activeRules';

export const DRAGONBLOOD_REF = '{actor|flags.system.dragonblood.';

/** I campi dell'esemplare draconico scelto col retaggio (dragon, tradition, …), se c'è */
function exemplarPick(character: Character): Record<string, unknown> | undefined {
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    return storedChoiceSelections(heritage?.rules, character.heritageChoices, heritage?.name).selections.dragonblood as Record<string, unknown> | undefined;
}

/** Il drago dell'esemplare (`cloud`, `omen`, …), le stesse chiavi delle scelte di Dragon Form */
export function getDraconicExemplarDragon(character: Character): string | undefined {
    const dragon = exemplarPick(character)?.dragon;
    return typeof dragon === 'string' && dragon ? dragon : undefined;
}

/** Il riferimento dentro un atomo sostituito dal campo dell'esemplare scelto; senza la scelta l'atomo resta com'è. */
export function resolveDragonbloodAtom(atom: string, character: Character): string {
    if (!atom.includes(DRAGONBLOOD_REF)) return atom;
    const pick = exemplarPick(character);
    return atom.replace(/\{actor\|flags\.system\.dragonblood\.(\w+)\}/g, (ref, field: string) => {
        const v = pick?.[field];
        return typeof v === 'string' && v ? v : ref;
    });
}
