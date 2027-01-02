/**
 * Che cosa tira un incantesimo senza danno nel dato: quello che è scritto nel suo testo. Un solo posto per la finestra dei dadi,
 * la cella della riga (components/desktop/spells/spellTextRollFormulas.ts) e «serve aprire la finestra?» dei lanci da oggetto.
 */
import type { LoadedSpell } from '../data/pf2e-loader';
import type { Character } from '../types/character';
import { SPELL_PROSE_DAMAGE } from '../data/spellProseDamage';
import { SPELLS_NO_DESCRIPTION_DAMAGE, SPELL_DESCRIPTION_DAMAGE_HEIGHTENING } from '../data/spellPersistentFromText';
import { heightenDamageString } from './spellHeightening';
import { spellDescriptionRolls, type SpellTextRoll } from './spellDescriptionDamage';

/** I tiri del testo al rango del lancio (vuoto: il testo non ha tiri, o non sono un tiro base) */
export function getSpellTextRolls(character: Character, spell: LoadedSpell, castRank: number): SpellTextRoll[] {
    if (SPELLS_NO_DESCRIPTION_DAMAGE.has(spell.name)) return [];
    const rolls = spellDescriptionRolls(spell.rawDescription || spell.description || '', character, { withoutPersistent: spell.persistentOnly, rank: castRank });
    const prose = SPELL_PROSE_DAMAGE[spell.name];
    if (prose && !spell.damage && !rolls.length) {
        // Il loader mette i trucchetti a 0. La prima serie di dadi è quella del 1° grado.
        const base = Math.max(1, spell.baseRank ?? spell.rank);
        return prose.map(({ increment, interval, ...roll }) => {
            const breath = spell.spelldrinker?.breath;
            if (breath) roll.damage = roll.damage.replace(/\bfire\b/g, breath);
            const steps = Math.floor((castRank - base) / interval);
            if (!increment || steps <= 0) return roll;
            const increases = Object.fromEntries(roll.damage.split(' + ').map((_, i) => [i, increment]));
            return { ...roll, damage: heightenDamageString(roll.damage, increases, steps) ?? roll.damage };
        });
    }
    // Rusting Grasp writes only the two persistent amounts as @Damage. Both targets also take
    // initial damage, but only the creature/hazard roll increases.
    if (spell.name === 'Rusting Grasp') {
        const steps = castRank - (spell.baseRank ?? spell.rank);
        const creature = 'spell.targetCreatureOrHazard';
        const item = 'spell.targetItem';
        return [
            { damage: heightenDamageString('8d6', { 0: '2d6' }, steps) ?? '8d6', targetKey: creature },
            { damage: '2d6', targetKey: item },
            ...rolls.map((roll, i): SpellTextRoll => ({ ...roll, targetKey: i === 0 ? creature : item })),
        ];
    }
    const heighten = SPELL_DESCRIPTION_DAMAGE_HEIGHTENING[spell.name];
    if (!heighten) return rolls;
    const steps = Math.floor((castRank - (spell.baseRank ?? spell.rank)) / heighten.interval);
    if (steps <= 0) return rolls;
    return rolls.flatMap(roll => {
        const increase = (part: string, n: number) => heightenDamageString(part, { 0: heighten.increment }, n) ?? part;
        // Water and wood: the caster assigns each additional die to either damage type.
        const parts = roll.damage.split(' + ');
        if (spell.name === 'Elemental Breath' && parts.length === 2) {
            return Array.from({ length: steps + 1 }, (_, i) => ({
                damage: increase(parts[0], steps - i) + ' + ' + increase(parts[1], i),
            }));
        }
        return [{ ...roll, damage: increase(roll.damage, steps) }];
    });
}
