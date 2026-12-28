/**
 * Rogue Eldritch Trickster (racket): scegli un archetipo multiclasse da incantatore e ottieni la sua
 * Dedizione come talento bonus (anche senza il prerequisito di livello). Il talento e' una voce 'bonus'
 * marcata grantedBy 'eldritch-trickster', ricostruita a ogni ricalcolo: cambiando racket o scelta sparisce da sola.
 * Magical Trickster e' di livello 2 per questo racket (getEffectiveFeatLevel, usato da FeatBrowser).
 * classKeyAbility propone anche la caratteristica da incantatore della Dedizione scelta.
 */

import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { viewForClass } from './classFeatureOf';
import { getClassNameById } from '../data/classMetadata';
import { SECOND_CLASS_GRANT_PREFIX } from './grantTags';

export const ELDRITCH_TRICKSTER_GRANT = 'eldritch-trickster';
const suspendedGrant = SECOND_CLASS_GRANT_PREFIX + ELDRITCH_TRICKSTER_GRANT;

import { ELDRITCH_TRICKSTER_ARCHETYPES } from './rogueRacketData';
export { ELDRITCH_TRICKSTER_ARCHETYPES };

export function isEldritchTrickster(character: Character): boolean {
    // Dual Class: the Rogue may be the second class (its view carries the racket as classSpecializationId)
    return viewForClass(character, 'Rogue').classSpecializationId === 'racket_eldritch_trickster';
}

/** Slug del talento di dedizione scelto (undefined senza racket o scelta valida). */
export function getEldritchDedicationSlug(character: Character): string | undefined {
    const id = character.eldritchTricksterArchetype;
    if (!id || !isEldritchTrickster(character)) return undefined;
    return ELDRITCH_TRICKSTER_ARCHETYPES.some(a => a.id === id) ? `${id}-dedication` : undefined;
}

/** Il piano conserva anche la scelta del Ladro come seconda classe a variante spenta. */
export function plannedEldritchDedication(character: Character) {
    const suspended = !character.variantRules?.dualClass && character.secondaryClassId !== character.classId
        && !!character.secondaryClassId && getClassNameById(character.secondaryClassId) === 'Rogue'
        && character.secondaryClassSpecializationId === 'racket_eldritch_trickster';
    const slug = suspended
        ? getEldritchDedicationSlug({ ...character, classSpecializationId: character.secondaryClassSpecializationId })
        : getEldritchDedicationSlug(character);
    return { suspended, slug };
}

/** Pure: restituisce lo stesso oggetto se non cambia nulla. */
export function ensureEldritchTricksterDedication(character: Character): Character {
    // feats-grezzo: ensureGrantedFeats rigenera la voce concessa sulla lista completa (indici e copie inattive comprese)
    const feats = character.feats || [];
    // Keep an existing second-class grant dormant, including its choices. Only
    // the active racket creates a grant or uses its ordinary tag (skill baselines).
    const { suspended, slug } = plannedEldritchDedication(character);
    const tag = suspended ? suspendedGrant : ELDRITCH_TRICKSTER_GRANT;
    const previous = suspended ? ELDRITCH_TRICKSTER_GRANT : suspendedGrant;
    const entries = feats.some(f => f.grantedBy === previous)
        ? feats.map(f => f.grantedBy === previous ? { ...f, grantedBy: tag } : f) : feats;
    // slug/_id, own copy redundant only when already active at level 1 (the racket's level; a copy taken higher does not
    // cover the grant) and rebuild when racket or choice change: ensureGrantedFeats
    const rawId = slug ? getFeatById(slug)?.rawId : undefined;
    // A new level-one copy must not retire the dormant entry and its answers.
    if (suspended) {
        const kept = entries.filter(f => f.grantedBy !== tag || f.featId === slug || f.featId === rawId);
        return entries === feats && kept.length === feats.length ? character : { ...character, feats: kept };
    }
    const wanted = slug ? [{ slug, rawIds: rawId ? [rawId] : [], level: 1, slotType: 'archetype' as const }] : [];
    const next = ensureGrantedFeats(entries, tag, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}

/** Livello minimo con cui il personaggio puo' prendere il talento: Magical Trickster e' di livello 2 per l'Eldritch Trickster. */
export function getEffectiveFeatLevel(character: Character | undefined, feat: { id: string; rawId?: string; level: number }): number {
    if (character && isEldritchTrickster(character) && (feat.id === 'magical-trickster' || feat.rawId === 'mxO7u59ms58q7zyj')) {
        return Math.min(feat.level, 2);
    }
    return feat.level;
}
