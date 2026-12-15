/**
 * Danni di un amp del Psichico (pannello Amp): stessa funzione delle righe incantesimo (`resolveSpellDamage`),
 * quindi Psiche scatenata, buff ai danni (un bonus per tipo) e condizioni entrano anche qui.
 */

import type { Character } from '../types/character';
import type { AmpNumeric } from './psychicAmpData';
import { resolveSpellDamage } from './spellRollModifiers';

/**
 * Le voci "Danno extra rispetto al non potenziato" sono solo la differenza di dadi (il danno base lo tira la riga
 * dell'incantesimo, che ha già i bonus), il danno di precisione non riceve bonus di stato e "Danno per tipo"
 * (Telekinetic Rend: si tira una volta per tipo, il bonus entrerebbe due volte): restano dadi puri.
 */
function numericTakesDamageBonus(numeric: AmpNumeric): boolean {
    if (numeric.kind !== 'damage') return false;
    return !/^(extra damage|precision damage|damage per type)/i.test(numeric.labelEn);
}

/** Formula da mostrare e tirare per la voce numerica di un amp: con i bonus ai danni solo se la voce è un danno pieno. */
export function resolveAmpNumericRoll(
    character: Character,
    cantripName: string,
    numeric: AmpNumeric,
    value: string,
    rank: number,
): string {
    if (!numericTakesDamageBonus(numeric)) return value;
    return resolveSpellDamage(character, { name: cantripName }, value, rank).damage;
}
