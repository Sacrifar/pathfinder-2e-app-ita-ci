/**
 * Gli incantesimi che si possono lanciare da uno slot ristretto (`RestrictedSlot`), cioè le righe del gruppo nel pannello Incantesimi e le
 * fonti del selettore delle evocazioni. Derivati a ogni lettura da `allowed` (ID Foundry o slug): non si salva nulla.
 */
import type { LoadedSpell } from '../data/pf2e-loader';
import type { Character, RestrictedSlot } from '../types/character';
import { offersSpontaneousRank, spontaneousSpellRanks } from './spellHeightening';
import { getSpellBySlug } from './spellSlug';

/**
 * Slot che non danno incantesimi nuovi: si lancia solo quello che è già nel repertorio, con le regole dello spontaneo
 * (`allowed` di Master Summoner è l'elenco di TUTTE le evocazioni del gioco).
 */
const REPERTOIRE_SOURCES: ReadonlySet<RestrictedSlot['source']> = new Set<RestrictedSlot['source']>(['master-summoner', 'conscious-spell-specialization']);

type Resolve = (idOrSlug: string) => LoadedSpell | undefined;

/**
 * Chiave del promemoria per il gruppo d'evocazione senza righe: manca un'evocazione nel repertorio, o c'è ma non si può
 * lanciare a quel rango. `undefined` per gli altri slot ristretti.
 */
export function getEmptySummonSlotHint(character: Character, slot: RestrictedSlot, resolve: Resolve): string | undefined {
    if (slot.source !== 'master-summoner' || getRestrictedSlotSpells(character, slot, resolve).length > 0) return undefined;
    const hasSummon = [...spontaneousSpellRanks(character, resolve).values()].some(({ spell }) =>
        spell.rank <= slot.rank && spell.traits.some(t => t === 'summon' || t === 'incarnate'));
    return hasSummon ? 'spells.summonSlotNotCastable' : 'spells.summonSlotNoSpell';
}

/** Gli incantesimi (non potenziati) dello slot, nell'ordine di `allowed`, fino al suo rango */
export function getRestrictedSlotSpells(character: Character, slot: RestrictedSlot, resolve: Resolve): LoadedSpell[] {
    const out: LoadedSpell[] = [];
    const repertoire = REPERTOIRE_SOURCES.has(slot.source) ? spontaneousSpellRanks(character, resolve) : undefined;
    for (const entry of slot.allowed) {
        // lo slug senza apostrofo («deaths-call», come lo scrive lo Psichico) non è nell'indice del pannello
        const spell = resolve(entry) ?? getSpellBySlug(entry);
        if (!spell || spell.rank < 1 || spell.rank > slot.rank || out.some(s => s.id === spell.id)) continue;
        if (repertoire) {
            const learned = repertoire.get(spell.id);
            // Legendary Summoner intensifica al 10° ogni evocazione del repertorio.
            if (!learned || (!(slot.source === 'master-summoner' && slot.rank === 10) && !offersSpontaneousRank(learned, slot.rank))) continue;
        }
        out.push(spell);
    }
    return out;
}
