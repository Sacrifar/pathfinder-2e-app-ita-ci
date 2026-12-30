/**
 * Dual Class (Gamemastery Guide pp. 192-193): the feats the SECOND class's specialization grants, derived on every recalculation
 * from the stored `secondaryClassSpecializationId`.
 *
 * The same producers as the first class run on a view of the character with the second class as its class (only the entries
 * this step wrote earlier, with their native tags), and their output is stored with the `second-class:` prefix:
 * - the specialization table (`classGrantedFeats.ts`: muse, methodology, style, order…), as `applyClassSpecializationSelection`;
 * - the doctrine grants of the Cleric (`ensureCloisteredDomainInitiate`, `ensureWarpriestFeats`, which also serves the Ranger's
 *   Vindicator edge).
 * The prefix keeps the first class's steps from removing them (they drop every `doctrine:*` entry when the class is not a
 * Cleric) and keeps the two classes' grants apart.
 *
 * Builder invariant: with Dual Class off the entries stay, inactive (`getActiveFeats`), so a domain chosen on Domain Initiate
 * comes back with the variant. Changing the second class or its specialization replaces them, as it does for the first class.
 * Entries are kept in place (new ones go at the end): the sheet settles in one recalculation.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { getGrantedFeatsForSpecialization } from '../data/classGrantedFeats';
import { ensureCloisteredDomainInitiate, ensureWarpriestFeats } from './clericDomainSystem';
import { hasCoveringGrantedFeat, specializationGrantTag } from './specializationGrantedFeats';
import { getActiveSecondaryClassId } from './secondaryClassView';
import { isSecondClassGrantTag, SECOND_CLASS_GRANT_PREFIX } from './grantTags';

const key = (f: Pick<CharacterFeat, 'grantedBy' | 'featId'>) => `${f.grantedBy ?? ''}|${f.featId}`;
const withTag = (f: CharacterFeat, grantedBy: string): CharacterFeat => ({ ...f, grantedBy });

/** The feats the second class's specialization and doctrine grant (`second-class:` tags), in the order of `character.feats`. */
function wantedSecondClassGrants(character: Character, secondClassId: string, own: CharacterFeat[], others: CharacterFeat[]): CharacterFeat[] {
    const spec = character.secondaryClassSpecializationId;
    const view: Character = {
        ...character,
        classId: secondClassId,
        classSpecializationId: spec,
        secondaryClassId: character.classId,
        secondaryClassSpecializationId: character.classSpecializationId,
        feats: own.map(f => withTag(f, f.grantedBy!.slice(SECOND_CLASS_GRANT_PREFIX.length))),
    };
    const isCleric = getClassNameById(secondClassId) === 'Cleric';
    let feats = ensureWarpriestFeats(ensureCloisteredDomainInitiate(view, isCleric), isCleric).feats;

    // Specialization table: the grants of the current specialization only (another one's leave, as in applyClassSpecializationSelection)
    const tag = typeof spec === 'string' && spec ? specializationGrantTag(spec) : undefined;
    feats = feats.filter(f => !f.grantedBy?.startsWith('specialization:') || f.grantedBy === tag);
    if (tag) {
        for (const g of getGrantedFeatsForSpecialization(secondClassId, spec as string)) {
            if (feats.some(f => f.grantedBy === tag && f.featId === g.featId)) continue;
            feats = [...feats, { featId: g.featId, level: g.grantedAtLevel, source: g.source, slotType: g.slotType, grantedBy: tag }];
        }
    }

    const before = new Set(view.feats.map(key));
    return feats
        .filter(f => !!f.grantedBy)
        // A new grant the character already owns (taken by hand, or granted by the first class) active at the grant's level is
        // covered, as for the first class; one written earlier stays (no flapping between passes)
        .filter(f => before.has(key(f)) || !hasCoveringGrantedFeat(others, f.featId, Math.max(1, f.level ?? 1), '\u0000'))
        .map(f => withTag(f, SECOND_CLASS_GRANT_PREFIX + f.grantedBy));
}

export function ensureSecondaryClassGrantedFeats(character: Character): Character {
    const secondClassId = getActiveSecondaryClassId(character);
    const feats = character.feats ?? [];
    if (!secondClassId) {
        // Dual Class off: the entries stay, inactive (getActiveFeats); they come back with the variant.
        // Dual Class on without a second class (cleared, or the same as the first): nothing grants them any more
        if (!character.variantRules?.dualClass || !feats.some(f => isSecondClassGrantTag(f.grantedBy))) return character;
        return { ...character, feats: feats.filter(f => !isSecondClassGrantTag(f.grantedBy)) };
    }
    const own = feats.filter(f => isSecondClassGrantTag(f.grantedBy));
    const others = feats.filter(f => !isSecondClassGrantTag(f.grantedBy));
    const wanted = new Map(wantedSecondClassGrants(character, secondClassId, own, others).map(f => [key(f), f]));

    let changed = false;
    const next: CharacterFeat[] = [];
    for (const f of feats) {
        if (!isSecondClassGrantTag(f.grantedBy)) { next.push(f); continue; }
        if (!wanted.has(key(f))) { changed = true; continue; }
        wanted.delete(key(f));
        next.push(f); // the stored entry, with its choices (the domain of Domain Initiate)
    }
    for (const f of wanted.values()) { next.push(f); changed = true; }
    return changed ? { ...character, feats: next } : character;
}
