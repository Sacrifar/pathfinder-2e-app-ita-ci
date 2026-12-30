import { localizeSpellDamage } from './spellText';

/**
 * Title (tooltip) of the damage on a Strike card when an armed tick changes the damage type (Dazing Blow: bludgeoning): the card shows the base damage,
 * the tooltip the damage the roll will deal. The first mention of the base damage type in the text is replaced by the armed one.
 * Nothing armed, or the same type: the text as it is.
 */
export function damageTitleWithArmedType(damageText: string, baseType: string | undefined, armedType: string | undefined, language: string): string {
    if (!armedType || !baseType || armedType.toLowerCase() === baseType.toLowerCase()) return damageText;
    const from = localizeSpellDamage(baseType, language);
    const to = localizeSpellDamage(armedType, language);
    if (!from || !to || !damageText.includes(from)) return damageText;
    return damageText.replace(from, to);
}
