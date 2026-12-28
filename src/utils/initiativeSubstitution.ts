/**
 * Initiative with a fixed result instead of a d20 (fortune): `SubstituteRoll` rules on the `initiative` selector whose
 * predicate is the feat's own option pick (Chronoskimmer Dedication: stabilize = 10, destabilize = 19 on a success of the
 * flat check or 1 on a failure, each "+ the modifier you would have used"). The pick is a choice of the moment made in the
 * situational panel (`kind: 'option'`): no pick = the initiative is rolled normally, so nothing here is always on.
 */
import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { rollOptionPickValues, setFeatDailyPick } from './featDailyPicks';
import { camelFlag } from './itemRuleChoices';

export interface InitiativeSubstitution {
    featId: string;
    featName: string;
    /** The value that replaces the d20 result: the total is `base` + the initiative modifier */
    base: number;
    /** The option the player picked (`stabilize`, `destabilize-success`, ...): also the suffix of `situational.pickOption.<pick>` */
    pick: string;
    /** Key of the pick in the feat's `choiceMap` */
    flag: string;
}

/** The substitution the character has picked for its initiative, if any (the first feat that has one). */
export function getInitiativeSubstitution(character: Character): InitiativeSubstitution | undefined {
    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;
        const feat = getFeatById(cf.featId);
        if (!feat || !Array.isArray(feat.rules)) continue;
        const rules = feat.rules as Array<Record<string, unknown>>;
        const substitutes = rules.filter(r => r?.key === 'SubstituteRoll' && [r.selector].flat().includes('initiative') && typeof r.value === 'number');
        if (substitutes.length === 0) continue;
        const picked = rollOptionPickValues(rules, cf.choiceMap, character.level);
        for (const r of substitutes) {
            const atoms = [r.predicate].flat().filter((a): a is string => typeof a === 'string');
            if (atoms.length === 0) continue;
            // every atom must be `<option>:<value>` of the feat's own pick and match what the player picked
            let pick: string | undefined;
            let pickOption: string | undefined;
            const all = atoms.every(a => {
                const option = Object.keys(picked).find(o => a.startsWith(`${o}:`));
                if (!option || picked[option] !== a.slice(option.length + 1)) return false;
                pick = picked[option];
                pickOption = option;
                return true;
            });
            if (all && pick && pickOption) return { featId: cf.featId, featName: feat.name, base: r.value as number, pick, flag: camelFlag(pickOption) };
        }
    }
    return undefined;
}

/**
 * The character without the pick of the substitution in use: the feat says "when you roll initiative, you can choose one of
 * three options", so the choice belongs to one initiative roll and is spent when that roll is recorded.
 */
export function clearInitiativeSubstitution(character: Character): Character {
    const substitution = getInitiativeSubstitution(character);
    return substitution ? setFeatDailyPick(character, substitution.featId, substitution.flag, '') : character;
}
