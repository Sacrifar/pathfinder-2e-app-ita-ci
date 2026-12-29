import { backgrounds } from '../data';
import { getDeityById } from '../data/deities';
import { ZODIAC_SIGNS } from '../data/innateSpellSources';
import { CARAVAN_SIGNS, HARROW_SUITS, savedSign } from '../data/backgroundSigns';
import type { AbilityName, Character } from '../types';
import { backgroundBoostRule, backgroundDataId } from './backgroundBoostRule';

const abilities = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const isAbility = (a: string): a is AbilityName => abilities.includes(a);
const empty = '' as AbilityName; // Empty slot in abilityBoosts.background

type Background = { id?: string; abilityBoosts?: readonly string[] };
type Picks = Pick<Character, 'backgroundChoice' | 'backgroundChoices' | 'deityId' | 'abilityBoosts'>;

/** Resolve the old innate registry slug without rewriting saved characters. */
export function getBoostBackground(id?: string) {
    if (!id) return undefined;
    const backgroundId = backgroundDataId(id);
    return backgrounds.find(b => b.id === backgroundId);
}

/** The two equal groups are flattened into one list by transformBackground. */
function huntedOptions(bg: Background): AbilityName[] {
    return [...new Set(bg.abilityBoosts?.filter(isAbility))];
}

/** Catalogs describe the rule before the character has chosen a sign or deity. */
export function specialBackgroundBoostLabel(bg: Background, t: (key: string) => string) {
    switch (backgroundBoostRule(bg.id)) {
        case 'The Hunted': return t('browser.huntedBoosts').replace('{options}', huntedOptions(bg).map(a => t(`ability.${a}`)).join(', '));
        case 'Sign Bound':
        case 'Zodiac Bound': return t('browser.zodiacBoosts');
        case 'Harrow-Chosen': return t('browser.harrowChosenBoosts');
        case 'Harrow-Led': return t('browser.harrowLedBoosts');
        case 'Raised by Belief': return t('browser.beliefBoosts');
    }
}

/** Backgrounds whose slots cannot be read as one list of options plus free boosts.
 * The display order (restricted, free) need not be the saved order. Never fill a missing pick from
 * the current sign: changing it must not grant an attribute the player hasn't picked.
 */
export function specialBackgroundBoosts(bg: Background | undefined, c: Picks) {
    if (!bg) return undefined;
    const rule = backgroundBoostRule(bg.id);
    let options: AbilityName[];
    switch (rule) {
        case 'The Hunted':
            options = huntedOptions(bg);
            break;
        case 'Zodiac Bound':
        case 'Sign Bound':
        case 'Harrow-Chosen': {
            const sign = rule === 'Zodiac Bound' ? savedSign(ZODIAC_SIGNS, c.backgroundChoice)
                : rule === 'Sign Bound' ? savedSign(CARAVAN_SIGNS, c.backgroundChoice) : savedSign(HARROW_SUITS, c.backgroundChoice);
            options = sign ? [sign.ability] : [];
            break;
        }
        case 'Harrow-Led': {
            const suits = [c.backgroundChoices?.alignedSuit, c.backgroundChoices?.misalignedSuit];
            options = [...new Set(suits.flatMap(key => savedSign(HARROW_SUITS, key)?.ability ?? []))];
            break;
        }
        case 'Raised by Belief':
            options = c.deityId ? getDeityById(c.deityId)?.attributes?.filter(isAbility) ?? [] : [];
            break;
        default:
            return undefined;
    }

    const saved = c.abilityBoosts?.background ?? [];
    const hasFreeBoost = rule !== 'The Hunted';
    if (hasFreeBoost && !options.length) {
        return { selected: [...new Set(saved.filter(isAbility))].slice(0, 2), required: 2, backgroundOptions: undefined, hasFreeBoost };
    }

    return restrictedBoosts(options, hasFreeBoost, saved);
}

/** Re-evaluate the whole pair after a click as well as when opening a sheet. */
export function restrictedBoosts(options: AbilityName[], hasFreeBoost: boolean, saved: AbilityName[]) {
    const [first, second] = saved;
    let selected: AbilityName[];
    if (!hasFreeBoost) {
        selected = [options.includes(first) ? first : empty, second !== first && options.includes(second) ? second : empty];
    } else if (options.includes(first)) {
        selected = [first, second !== first && isAbility(second) ? second : empty];
    } else if (first && options.includes(second)) {
        selected = [second, isAbility(first) ? first : empty];
    } else {
        // Neither fits: keep the free slot, or recover the only pick if it was in the other slot.
        selected = [empty, isAbility(second) ? second : isAbility(first) ? first : empty];
    }
    return { selected, required: 2, backgroundOptions: options, hasFreeBoost, savedBackground: [...saved] };
}
