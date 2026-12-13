import { getSpellById } from '../../data/pf2e-loader';
import { stripHealingUntyped } from '../../utils/spellHealingLabel';
import { localizeSpellDamage } from '../../utils/spellText';

/**
 * Testo di una formula nel titolo dei pulsanti danno / critico / cura della finestra dei dadi.
 * Una cura non ha un tipo di danno: «1d10+4 senza tipo» (Soothe) diventa «1d10+4», come in SpellsPanel e SpellRow.
 * `SpellRollData` non porta i tratti dell'incantesimo: la cura si riconosce dal dato (`getSpellById`), oppure è dichiarata da chi chiama
 * (`isHealingFormula`: il pulsante «Guarigione» di Guarigione & co. mostra per definizione una formula di cura).
 * Un incantesimo non trovato nel dato non viene filtrato alla cieca; un incantesimo di danno mantiene il suo tipo.
 */
export function spellRollTitleFormula(
    spellData: { spellId: string },
    formula: string,
    language: 'en' | 'it',
    isHealingFormula = false,
): string {
    const localized = localizeSpellDamage(formula, language);
    if (isHealingFormula) return stripHealingUntyped({ healingOnly: true }, localized);
    const spell = getSpellById(spellData.spellId);
    return spell ? stripHealingUntyped(spell, localized) : localized;
}
