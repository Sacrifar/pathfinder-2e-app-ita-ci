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

export const ELDRITCH_TRICKSTER_GRANT = 'eldritch-trickster';

/** Archetipi con talenti di incantesimo base/esperto/maestro (tag spellcasting-multiclass-archetype). */
export const ELDRITCH_TRICKSTER_ARCHETYPES: { id: string; en: string; it: string }[] = [
    { id: 'animist', en: 'Animist', it: 'Animista' },
    { id: 'bard', en: 'Bard', it: 'Bardo' },
    { id: 'cleric', en: 'Cleric', it: 'Chierico' },
    { id: 'druid', en: 'Druid', it: 'Druido' },
    { id: 'magus', en: 'Magus', it: 'Magus' },
    { id: 'oracle', en: 'Oracle', it: 'Oracolo' },
    { id: 'psychic', en: 'Psychic', it: 'Psichico' },
    { id: 'sorcerer', en: 'Sorcerer', it: 'Stregone' },
    { id: 'summoner', en: 'Summoner', it: 'Evocatore' },
    { id: 'witch', en: 'Witch', it: 'Strega' },
    { id: 'wizard', en: 'Wizard', it: 'Mago' },
];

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

/** Pure: restituisce lo stesso oggetto se non cambia nulla. */
export function ensureEldritchTricksterDedication(character: Character): Character {
    // feats-grezzo: ensureGrantedFeats rigenera la voce concessa sulla lista completa (indici e copie inattive comprese)
    const feats = character.feats || [];
    const slug = getEldritchDedicationSlug(character);
    // slug/_id, own copy redundant only when already active at level 1 (the racket's level; a copy taken higher does not
    // cover the grant) and rebuild when racket or choice change: ensureGrantedFeats
    const rawId = slug ? getFeatById(slug)?.rawId : undefined;
    const wanted = slug ? [{ slug, rawIds: rawId ? [rawId] : [], level: 1, slotType: 'archetype' as const }] : [];
    const next = ensureGrantedFeats(feats, ELDRITCH_TRICKSTER_GRANT, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}

/** Livello minimo con cui il personaggio puo' prendere il talento: Magical Trickster e' di livello 2 per l'Eldritch Trickster. */
export function getEffectiveFeatLevel(character: Character | undefined, feat: { id: string; rawId?: string; level: number }): number {
    if (character && isEldritchTrickster(character) && (feat.id === 'magical-trickster' || feat.rawId === 'mxO7u59ms58q7zyj')) {
        return Math.min(feat.level, 2);
    }
    return feat.level;
}
