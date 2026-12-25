/**
 * Gli incantesimi che si possono lanciare da uno slot ristretto (`RestrictedSlot`), cioè le righe del gruppo nel pannello Incantesimi e le
 * fonti del selettore delle evocazioni. Derivati a ogni lettura da `allowed` (ID Foundry o slug): non si salva nulla.
 */
import type { LoadedSpell } from '../data/pf2e-loader';
import type { Character, RestrictedSlot } from '../types/character';
import { isSignatureSpell } from './spellHeightening';
import { getSpellBySlug } from './spellSlug';
import { getEffectiveRepertoire } from './esotericPolymath';

/**
 * Slot che non danno incantesimi nuovi: si lancia solo quello che è già nel repertorio, con le regole dello spontaneo
 * (`allowed` di Master Summoner è l'elenco di TUTTE le evocazioni del gioco).
 */
const REPERTOIRE_SOURCES: ReadonlySet<RestrictedSlot['source']> = new Set<RestrictedSlot['source']>(['master-summoner', 'conscious-spell-specialization']);

type Resolve = (idOrSlug: string) => LoadedSpell | undefined;

function castableFromRepertoire(character: Character, spell: LoadedSpell, slot: RestrictedSlot, resolve: Resolve): boolean {
    const casting = character.spellcasting;
    if (!getEffectiveRepertoire(character).some(id => resolve(id)?.id === spell.id)) return false;
    // Legendary Summoner (lo slot d'evocazione di 10° è solo suo): ogni summon / incarnate del repertorio, intensificato al 10°.
    // Negli altri ranghi Master Summoner non cambia le regole dello spontaneo: conosciuto a quel rango, o distintivo (uno per rango).
    if (spell.rank === slot.rank || (slot.source === 'master-summoner' && slot.rank === 10)) return true;
    return isSignatureSpell(character, spell.id)
        || !!casting?.heightenedSpells?.some(h => !h._esotericPolymath && resolve(h.spellId)?.id === spell.id && h.heightenedLevel === slot.rank);
}

/**
 * Chiave del promemoria per il gruppo d'evocazione senza righe: manca un'evocazione nel repertorio, o c'è ma non si può
 * lanciare a quel rango. `undefined` per gli altri slot ristretti.
 */
export function getEmptySummonSlotHint(character: Character, slot: RestrictedSlot, resolve: Resolve): string | undefined {
    if (slot.source !== 'master-summoner' || getRestrictedSlotSpells(character, slot, resolve).length > 0) return undefined;
    const hasSummon = getEffectiveRepertoire(character).some(id => {
        const spell = resolve(id);
        return !!spell && spell.rank >= 1 && spell.rank <= slot.rank && spell.traits.some(t => t === 'summon' || t === 'incarnate');
    });
    return hasSummon ? 'spells.summonSlotNotCastable' : 'spells.summonSlotNoSpell';
}

/** Gli incantesimi (non potenziati) dello slot, nell'ordine di `allowed`, fino al suo rango */
export function getRestrictedSlotSpells(character: Character, slot: RestrictedSlot, resolve: Resolve): LoadedSpell[] {
    const out: LoadedSpell[] = [];
    for (const entry of slot.allowed) {
        // lo slug senza apostrofo («deaths-call», come lo scrive lo Psichico) non è nell'indice del pannello
        const spell = resolve(entry) ?? getSpellBySlug(entry);
        if (!spell || spell.rank < 1 || spell.rank > slot.rank || out.some(s => s.id === spell.id)) continue;
        if (REPERTOIRE_SOURCES.has(slot.source) && !castableFromRepertoire(character, spell, slot, resolve)) continue;
        out.push(spell);
    }
    return out;
}
