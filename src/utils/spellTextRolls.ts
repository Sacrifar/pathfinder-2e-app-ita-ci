/**
 * Che cosa tira un incantesimo senza danno nel dato: quello che è scritto nel suo testo. Un solo posto per la finestra dei dadi,
 * la cella della riga (components/desktop/spells/spellTextRollFormulas.ts) e «serve aprire la finestra?» dei lanci da oggetto.
 */
import type { LoadedSpell } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { SPELLS_NO_DESCRIPTION_DAMAGE, SPELL_DESCRIPTION_DAMAGE_HEIGHTENING } from '../data/spellPersistentFromText';
import { heightenDamageString } from './spellHeightening';
import { spellDescriptionRolls, type SpellTextRoll } from './spellDescriptionDamage';

/** I tiri del testo al rango del lancio (vuoto: il testo non ha tiri, o non sono un tiro base) */
export function getSpellTextRolls(character: Character, spell: LoadedSpell, castRank: number): SpellTextRoll[] {
    if (SPELLS_NO_DESCRIPTION_DAMAGE.has(spell.name)) return [];
    const rolls = spellDescriptionRolls(spell.rawDescription || spell.description || '', character, { withoutPersistent: spell.persistentOnly, rank: castRank });
    const heighten = SPELL_DESCRIPTION_DAMAGE_HEIGHTENING[spell.name];
    if (!heighten) return rolls;
    const steps = Math.floor((castRank - (spell.baseRank ?? spell.rank)) / heighten.interval);
    return rolls.map(roll => ({ ...roll, damage: heightenDamageString(roll.damage, { '0': heighten.increment }, steps) ?? roll.damage }));
}
