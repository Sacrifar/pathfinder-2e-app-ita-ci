import type { Character, CreatureSize } from '../types';
import { ancestries } from '../data';
import { getCustomSize } from './customEffects';
import { hasStanceCard } from './stanceState';
import { getActiveRules, buildSheetFacts, evaluateSheetPredicate, normalizeSize, resolveSelectionRef } from './activeRules';

/**
 * Character size: the ancestry size (or the player's pick for ancestries with a size
 * ChoiceSet: Automaton, Fleshwarp, Awakened Animal), then `CreatureSize` rules of the
 * heritage (Towering Bugbear, Toy Poppet, ...) and active feats (Enlarged Chassis,
 * Jotun's Heart). Situational ones (Dire Form, Ceremony of Growth) are ignored.
 * A numeric value («you grow one size larger», Applereed Mutagen) is that many steps on top; `ignoreSizeSteps` leaves them out, for the
 * reach (the larger size «does not have any additional effects beyond the potential change in space»).
 */
export function getCharacterSize(character: Character, { ignoreSizeSteps = false, beforeMantle = false }: { ignoreSizeSteps?: boolean; beforeMantle?: boolean } = {}): CreatureSize {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    let size: CreatureSize = normalizeSize(ancestry?.size) ?? 'medium';
    let steps = 0;
    const facts = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['CreatureSize'])) {
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        const raw = resolveSelectionRef(ar.rule.value, ar.selections);
        if (typeof raw === 'number') { steps += raw; continue; }
        const v = normalizeSize(raw);
        if (v) size = v;
    }
    size = getCustomSize(character) ?? size; // Custom Pack: Size Change effect
    if (!ignoreSizeSteps && steps) size = SIZE_STEPS[Math.max(0, Math.min(SIZE_STEPS.length - 1, SIZE_STEPS.indexOf(size) + steps))];
    if (!beforeMantle && hasStanceCard(character, 'assume-earths-mantle') && SIZE_STEPS.indexOf(size) < SIZE_STEPS.indexOf('large')) return 'large';
    return size;
}

const SIZE_STEPS: readonly CreatureSize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];
