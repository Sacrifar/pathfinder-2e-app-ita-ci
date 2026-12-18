/**
 * Chiave di stato per le azioni scelte di una variante (Guarigione 1/2/3 azioni, ecc.) nel pannello incantesimi.
 * La riga di classe usa l'id dell'incantesimo; le righe innate / da oggetto (`castSource: 'other'`) hanno una
 * chiave propria: lo stesso incantesimo può stare in entrambe e cambiare le azioni su una riga non deve cambiare l'altra.
 * `sourceKey` distingue due righe dello stesso incantesimo che vengono da fonti diverse (due copie di un oggetto
 * personalizzato, riga innata e riga "Concessi da oggetti"): senza, finirebbero sulla stessa chiave.
 */
import type { LoadedSpell } from '../data/pf2e-loader';
import { getSpellVariant, hasActionVariants, type SpellVariantResult } from './spellVariants';

export type SpellCastSource = 'slot' | 'other' | 'archetype';

export function spellVariantKey(spellId: string, castSource: SpellCastSource = 'slot', sourceKey?: string): string {
    if (castSource === 'archetype') return `archetype:${sourceKey}:${spellId}`;
    if (castSource !== 'other') return spellId;
    return sourceKey ? `innate:${spellId}:${sourceKey}` : `innate:${spellId}`;
}

/**
 * Variante (danno / cura per azioni spese) di una riga: la scelta letta dalla chiave della riga (classe o innata).
 * Riga e tiro la usano entrambi, così mostrano lo stesso valore. `null` se l'incantesimo non ha varianti.
 */
export function getRowSpellVariant(
    spell: LoadedSpell,
    variantActions: Record<string, number>,
    castSource: SpellCastSource,
    castRank: number,
    sourceKey?: string,
): SpellVariantResult | null {
    return hasActionVariants(spell) ? getSpellVariant(spell, variantActions[spellVariantKey(spell.id, castSource, sourceKey)] || 1, castRank) : null;
}
