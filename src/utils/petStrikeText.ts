/**
 * Texts of a companion's Strike, shared by the card's roll buttons (PetAttackRolls) and the printed sheet (utils/printCompanions.ts): what an
 * ability adds to the roll, the damage of its own after a Strike (Shred), and the damage line with its types in the language of the interface.
 * No number of its own: the dice and the bonuses come from `petStrikeExtras` and from the formula the card shows (`attack.damage`).
 */
import { parsePetDamage } from './petDamageRoll';
import type { PetStrikeAlwaysTyped, PetStrikeSeparateRoll, PetStrikeTick } from './petStrikeOptions';
import { localizeSpellDamage } from './spellText';

type Translate = (key: string) => string;

const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`);

/** A tick's text: its name, the case and what it adds («Carica del Cinghiale (+2 al tiro per colpire)»); the dice name their type only when it is not the Strike's */
export function petTickText(tick: PetStrikeTick, strikeDamageType: string, language: string, t: Translate): string {
    const effect = [
        tick.attackBonus ? `+${tick.attackBonus} ${t('pets.tick.toAttack')}` : '',
        tick.dice ? `+${tick.dice}${tick.diceType && tick.diceType !== strikeDamageType ? ` ${localizeSpellDamage(tick.diceType, language)}` : ''}` : '',
        tick.flat ? signed(tick.flat) : '',
        tick.typed ? `+${tick.typed.value} ${localizeSpellDamage(tick.typed.damageType, language)}` : '',
    ].filter(Boolean).join(' ');
    return `${language === 'it' ? tick.name.it : tick.name.en}${tick.qualifier ? `, ${t(tick.qualifier)}` : ''} (${effect})`;
}

/** Shred: «Dilaniare: 2d8 tagliente» */
export function petSeparateText(separate: PetStrikeSeparateRoll, language: string): string {
    return `${language === 'it' ? separate.name.it : separate.name.en}: ${separate.dice} ${localizeSpellDamage(separate.damageType, language)}`;
}

/**
 * The damage of a Strike as one line of text: «2d8+7 perforante», with the dice of another type the formula carries («+ 1d4 veleno») and the flat
 * damage a rule always adds («+ 1 fuoco», fire elemental eidolon). A formula without dice to roll (old data) is written as it is.
 */
export function petDamageText(attack: { damage?: string; damageType: string }, always: readonly PetStrikeAlwaysTyped[], language: string): string {
    const parts = parsePetDamage(attack.damage);
    const type = attack.damageType ? ` ${localizeSpellDamage(attack.damageType, language)}` : '';
    const base = parts ? parts.base : (attack.damage ?? '').trim();
    const extras = (parts?.extras ?? []).map(extra => ` + ${extra.dice} ${localizeSpellDamage(extra.damageType, language)}`).join('');
    const rules = always.map(rule => ` + ${rule.value} ${localizeSpellDamage(rule.damageType, language)}`).join('');
    return `${base}${type}${extras}${rules}`.trim();
}
