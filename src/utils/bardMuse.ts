/**
 * Riconoscimento della musa del Bardo (B725).
 *
 * Nei dati la musa e' una specializzazione di classe con id `muse_enigma`, `muse_maestro`, `muse_polymath`... (classSpecializations.ts), mentre i talenti
 * (e la scelta di Multifarious Muse e della Dedizione del Bardo) usano lo slug nudo («enigma»). I controlli dei prerequisiti confrontavano solo lo slug:
 * per un Bardo vero risultavano sempre non soddisfatti. Qui l'id si normalizza (toglie `muse_`) e si confronta con lo slug.
 *
 * ATTENZIONE: queste utilita' (Deep Lore, Bardic Lore, Esoteric/Ultimate Polymath, Versatile Signature, Lingering Composition, Studious Capacity,
 * Multifarious Muse) oggi non sono usate dall'app: il controllo vero dei requisiti di musa e' in `prereqValidator.ts` (gestisce gia' `muse_*`).
 * Il riallineamento serve solo a non lasciare codice che darebbe un risultato sbagliato se fosse collegato.
 */
import type { Character } from '../types/character';

/** `muse_enigma` -> `enigma`; uno slug nudo resta com'e' */
export function normalizeMuseId(id: string): string {
    return id.startsWith('muse_') ? id.slice('muse_'.length) : id;
}

/** `classSpecializationId` (stringa o elenco) e' la musa `slug` (anche come id dei dati `muse_<slug>`) */
export function museMatches(specializationId: Character['classSpecializationId'] | undefined, slug: string): boolean {
    const ids = Array.isArray(specializationId) ? specializationId : specializationId ? [specializationId] : [];
    return ids.some(id => normalizeMuseId(id) === slug);
}
