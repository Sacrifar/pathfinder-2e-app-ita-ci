/**
 * Copies of a repeatable feat: «you can select this feat more than once, choosing a different … each time». The values the other
 * copies already hold are not offered to a plan slot, and a slot whose saved value another copy holds too is flagged (nothing is
 * deleted: the player picks again). Plan only: the recalculation never reads this.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { getClassFeatureById } from '../data/classFeatures';
import { isRepeatableFeat } from './featAvailability';
import { isInactiveSecondClassGrant } from './featSlotUsage';
import { getFeatChoiceValue, LORE_SUBCATEGORY_PROMPT, type FeatChoice } from './featChoiceParsing';
import { fixedGrantedLore } from './grantedLore';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { resolveGrantedFeat } from './originGrants';
import { GRANT_PICK_PROMPTS } from './dedicationAnalyzer';
import { choiceSpell } from './featSpellChoices';

/** Feats where two copies may hold the same value, `true` = every choice, otherwise only the listed flags */
export const SAME_VALUE_ALLOWED: Record<string, true | string[]> = {
    // «This light can be any color»: the second take (trogloshi) widens the light, the color is cosmetic
    'crystal-luminescence': true,
};

/**
 * A feat pick that must differ even between repeatable feats («choosing a different feat each time»). The other feat pickers say
 * «you gain another … feat»: a feat that can be taken once is already left out as taken, a repeatable one can be gained again.
 */
const FEAT_PICKS_DIFFERENT = new Set(['general-training', 'advanced-general-training', 'elemental-overlap']);

/** Choices that draw from one same list: a value held by any of them is held for the others too, in either copy */
const SHARED_LISTS: Record<string, string[]> = {
    'fighting-horn': ['traitOne', 'traitTwo'],
    'tactical-expansion': ['firstTactic', 'secondTactic'],
    'tactical-excellence': ['firstTactic', 'secondTactic'],
    "officer's-education": ['firstTrainedSkill', 'secondTrainedSkill'],
};

/** The value a Kineticist gate junction fixes on the feat it gave (Wood: Terrain Expertise, forest): it is not stored on the entry */
export function gateFixedChoice(character: Character, entry: CharacterFeat, feat: Pick<LoadedFeat, 'name'>, flag: string): string | undefined {
    if (!entry.grantedBy?.startsWith('kineticist-junction-')) return undefined;
    const threshold = character.kineticistJunctions?.[Number(entry.grantedBy.slice('kineticist-junction-'.length))];
    if (!threshold?.gateId) return undefined;
    const rule = getClassFeatureById(threshold.gateId)?.rules?.find(r =>
        r.key === 'GrantItem' && r.uuid?.endsWith(`.Item.${feat.name}`) && r.preselectChoices?.[flag]);
    return rule?.preselectChoices?.[flag] as string | undefined;
}

/** Whether the copy at `entryIndex` asks its choice `index` at all. Versatile Mutation: one energy type the first time, two more the second */
export function isChoiceAsked(character: Character, entryIndex: number, feat: Pick<LoadedFeat, 'id'>, index: number): boolean {
    if (feat.id !== 'versatile-mutation') return true;
    // feats-grezzo: l'ordine di acquisizione conta tutte le copie, anche sopra il livello
    const occurrence = character.feats.slice(0, entryIndex + 1).filter(f =>
        !isInactiveSecondClassGrant(character, f) && getFeatById(f.featId)?.id === feat.id).length;
    return occurrence === 1 ? index === 0 : index > 0;
}

/** What one copy holds in one of its choices: the stored pick, or the one its source fixes without storing it */
function heldValue(character: Character, entry: CharacterFeat, feat: LoadedFeat, choices: FeatChoice[], index: number): string {
    const flag = choices[index].flag;
    // A flag asked several times (Versatile Mutation) is read at its exact place: an unused place must not borrow a neighbour's value
    if (choices.filter(c => c.flag === flag).length > 1) {
        const exact = Object.entries(entry.choiceMap ?? {}).find(([key]) => key.endsWith(`_${flag}_${index}`))?.[1];
        return exact ?? entry.choices?.[index] ?? '';
    }
    const saved = getFeatChoiceValue(entry, feat, flag, index) ?? entry.choices?.[index];
    return gateFixedChoice(character, entry, feat, flag) || saved
        || (feat.id === 'additional-lore' && entry.source === 'bonus' && fixedGrantedLore(entry.grantedBy)) || '';
}

function valueKey(choice: FeatChoice, value: string): string {
    if (choice.type === 'text' && (choice.prompt === LORE_SUBCATEGORY_PROMPT || choice.prompt === GRANT_PICK_PROMPTS.lore)) {
        return normalizeLoreName(value).toLowerCase();
    }
    if (choice.type === 'feat') return getFeatById(value)?.id ?? resolveGrantedFeat(value)?.id ?? value;
    if (choice.type === 'spell') return choiceSpell(value)?.id ?? value;
    return value.trim().toLowerCase();
}

function mustDiffer(feat: LoadedFeat, choice: FeatChoice): boolean {
    if (!isRepeatableFeat(feat)) return false;
    const allowed = SAME_VALUE_ALLOWED[feat.id];
    if (allowed === true || allowed?.includes(choice.flag)) return false;
    return choice.type !== 'feat' || FEAT_PICKS_DIFFERENT.has(feat.id);
}

/**
 * For the choice `choiceIndex` of the entry `entryIndex`: whether another copy of the feat already holds a value (or, for choices
 * that share a list, another choice of the same copy). `choices` are the feat's own choices, in their stored order.
 */
export function heldByOtherCopies(character: Character, entryIndex: number, feat: LoadedFeat, choices: FeatChoice[], choiceIndex: number): (value: string) => boolean {
    const choice = choices[choiceIndex];
    if (!mustDiffer(feat, choice)) return () => false;
    const shared = SHARED_LISTS[feat.id];
    const flags = shared?.includes(choice.flag) ? shared : [choice.flag];
    // feats-grezzo: tutte le copie, anche sopra il livello: la scelta di una copia che torna attiva non va doppiata
    const held = new Set((character.feats || []).flatMap((entry, i) => isInactiveSecondClassGrant(character, entry) || getFeatById(entry.featId)?.id !== feat.id ? [] : choices.flatMap((other, index) => {
        if (!flags.includes(other.flag) || (i === entryIndex && index === choiceIndex) || !isChoiceAsked(character, i, feat, index)) return [];
        const value = heldValue(character, entry, feat, choices, index);
        return value.trim() ? [valueKey(choice, value)] : [];
    })));
    // Among skills «Lore» is a family, not one skill: two copies can each take a different Lore
    return value => {
        const key = valueKey(choice, value);
        return !(choice.type === 'skill' && key === 'lore') && held.has(key);
    };
}

/** Spells the other copies of a repeatable feat picked in their registry slots («a second spell from the list») */
export function spellsPickedByOtherCopies(character: Character, entryIndex: number, feat: LoadedFeat, keys: string[]): string[] {
    if (!isRepeatableFeat(feat)) return [];
    // feats-grezzo: tutte le copie, come sopra
    return (character.feats || []).flatMap((entry, i) => i === entryIndex || isInactiveSecondClassGrant(character, entry) || getFeatById(entry.featId)?.id !== feat.id ? []
        : keys.map(key => entry.choiceMap?.[key] || (keys.length === 1 ? entry.choices?.[0] : '') || '').filter(Boolean))
        .map(value => choiceSpell(value)?.id ?? value);
}
