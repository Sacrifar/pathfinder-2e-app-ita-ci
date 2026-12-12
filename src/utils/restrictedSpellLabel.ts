/**
 * Etichetta di uno degli incantesimi ammessi in uno slot ristretto (`RestrictedSlot.allowed`). Il valore e' uno slug con la sua chiave
 * `spells.restricted.<slug>` (Heal, Harm, Summon Undead…), oppure l'ID Foundry (Gifted Power dell'Oracolo, Spell Mastery del Mago) o lo slug
 * del nome (Bane e Bless del Battle Creed, Raise Dead, gli incantesimi della mente dello Psichico): in quei casi si mostra il nome
 * localizzato dell'incantesimo. Un valore sconosciuto torna com'e'.
 * Usata dal pannello Incantesimi (SpellsPanel) e dalla pagina 4 della stampa.
 */
import type { RestrictedSlot } from '../types/character';
import { getSpellBySlug, getSpellByStoredId } from './spellSlug';

/**
 * «Questi slot possono contenere solo: …». Gli slot d'evocazione di Master Summoner ammettono ogni summon / incarnate
 * del gioco: si dicono i tratti, non l'elenco.
 */
export function restrictedSlotAllowedLabels(slot: Pick<RestrictedSlot, 'source' | 'allowed'>, translate: (key: string) => string, language: 'en' | 'it' = 'en'): string[] {
    if (slot.source === 'master-summoner') return [translate('spells.restrictedSummonTraits')];
    return slot.allowed.map(entry => restrictedSpellLabel(entry, translate, language));
}

export function restrictedSpellLabel(entry: string, translate: (key: string) => string, language: 'en' | 'it' = 'en'): string {
    const key = `spells.restricted.${entry}`;
    const label = translate(key);
    if (label && label !== key) return label;
    const spell = getSpellByStoredId(entry) ?? getSpellBySlug(entry); // il secondo: slug senza apostrofo
    if (spell) return language === 'it' && spell.nameIt ? spell.nameIt : spell.name;
    return entry;
}
