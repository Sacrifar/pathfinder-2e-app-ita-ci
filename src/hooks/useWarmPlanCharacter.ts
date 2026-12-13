import { startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Character } from '../types';
import type { PlanChoiceLabels } from '../utils/planChoiceTypes';
import { isFeatPlanChoicesCached, warmFeatPlanChoices } from '../utils/featPlanCache';

/**
 * The character the level plan is built from. It follows `character` in a low-priority render, and when the new character's
 * feat plan is not cached yet (a level change, a pick) the plan is computed in slices on the side while the previous plan
 * stays on screen: the plan costs hundreds of ms and must never freeze the sheet. Characters whose plan is cached (a toggle,
 * an HP change) are shown at once.
 */
export function useWarmPlanCharacter(character: Character, labels: PlanChoiceLabels, enabled: boolean): Character {
    const deferred = useDeferredValue(character);
    const [warm, setWarm] = useState<Character>(character);
    // `labels` is rebuilt every render by the caller: only `t` and `language` take part in the cache key
    const { t, language, getName } = labels;
    const stable = useMemo(() => ({ t, language, getName }), [t, language, getName]);
    useEffect(() => {
        if (!enabled) return undefined;
        return warmFeatPlanChoices(deferred, stable, () => startTransition(() => setWarm(deferred)));
    }, [deferred, stable, enabled]);
    return !enabled || isFeatPlanChoicesCached(deferred, stable) ? deferred : warm;
}
