/**
 * The facts of a character's sheet that the questions of a library effect read (`ChoiceSet` with a predicate like `weapon-parry`): the roll options the
 * sheet sets by itself (a feat's unconditional RollOption). A separate module from effectInstances.ts, which activeRules.ts imports (no import cycle).
 */
import type { Character } from '../types';
import { buildSheetFacts } from './activeRules';
import type { ChoiceFacts } from './effectInstances';

export function effectChoiceFacts(character: Character): ChoiceFacts {
    return buildSheetFacts(character).rollOptions;
}
