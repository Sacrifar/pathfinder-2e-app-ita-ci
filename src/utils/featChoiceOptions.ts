/**
 * Feat choices: available options, display values and pending (unanswered) choices.
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { skills } from '../data';
import { getActiveFeats, getOwnedFeatEntries } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { getFeats, getSpells, getClassById, getFeatById, getSpellById, getWeapons, getAncestryById, getHeritageById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import { hasFixedRankLore } from './fixedRankLores';
import { designatedWeaponOptions } from './designatedItems';
import { aristocraticArmsOptions } from './aristocraticArms';
import { EXEMPLAR_IKONS, getIkonById, isExemplar } from './exemplarIkons';
import { getImbueDef } from './exemplarSpark';
import { DOMAINS, getDeityDomainIds, getSelectedDomains, getAlternateDomainOptions, getAdvancedDomainOptions, splinterOptions } from './clericDomainSystem';
import type { Character } from '../types';
import { FeatChoice, FeatChoiceOption, parseFeatChoices, choiceSlug, getFeatChoiceValue, getCharacterEnhancementPicks, isHeritageKeyed, unlistedHeritageOptions } from './featChoiceParsing';
import { fitsSpellChoice, sameSpellChoice } from './featSpellChoices';
import { getDeities, getDeityById } from '../data/deities';
import { getSyncretismBenefitOptions, SYNCRETISM_FAVORED_WEAPON } from './clericSyncretism';
import { getOracleDomainOptions } from './archetypeChoiceOptions';
import { getOtherMysteryRevelationOptions } from './oracleChoices';
import { getParallelBreakthroughOptions } from './psychicConsciousMind';
import { getSorcererBloodline } from './sorcererBloodline';
import { getArchetypeDomainOptions, getDevoutMagicBlocked, DEVOUT_MAGIC_FLAG } from './archetypeDomainFeats';
import { getHellknightOrder, HELLKNIGHT_CROSS_ORDER_FLAG } from './hellknightOrderBenefits';
import { isArchetypeDedication, isFeatOfArchetype } from './archetypeDedication';
import { getAdoptedAncestrySlugs, isSpriteCharacter, resolveGrantedFeat } from './originGrants';
import { getKineticistDedicationElements } from './kineticistDedicationElements';
import { getKineticistElements, hasImpulseElements } from './kineticistElements';
import { viewForClass } from './classFeatureOf';
import { getCharacterValue, checkDefensePredicate, processRollOptions, type PredicateObject } from './featPredicates';
import { foundrySlug } from './foundrySlug';
import { shownEquipment } from './grantedItemsActive';

/**
 * Evaluate predicate with access to previous choices
 * This is used for filtering options based on earlier selections in a feat
 * For example, in Skill Mastery, the skill feat choice should only show feats
 * associated with the skills selected in previous choices (skillMaster and skillExpert)
 */
function evaluatePredicateWithChoices(
    character: Character,
    predicate: unknown,
    previousChoices?: Record<string, string>,
    slotLevel?: number
): boolean {
    if (!predicate) return true;
    const sub = (p: unknown) => evaluatePredicateWithChoices(character, p, previousChoices, slotLevel);

    // A predicate array means all entries must hold
    if (Array.isArray(predicate)) {
        return predicate.every(sub);
    }

    const pred = predicate as PredicateObject & { gte?: [string, number] };

    // Handle "or" predicate
    if (pred.or && Array.isArray(pred.or)) {
        return pred.or.some(sub);
    }

    // Handle "and" predicate
    if (pred.and && Array.isArray(pred.and)) {
        return pred.and.every(sub);
    }

    // Handle "not" predicate (a single statement in Foundry, an array in older data)
    if (pred.not !== undefined) {
        const list = Array.isArray(pred.not) ? pred.not : [pred.not];
        return !list.some(sub);
    }

    // Handle "nor" predicate (none of these)
    if (pred.nor && Array.isArray(pred.nor)) {
        return !pred.nor.some(sub);
    }

    // «at least 13th level» (Precious Alloys): the level of the slot that took the feat
    if (Array.isArray(pred.gte) && pred.gte[0] === 'self:level') {
        return (slotLevel ?? character.level) >= pred.gte[1];
    }

    // Handle "lte" (less than or equal)
    if (pred.lte !== undefined) {
        const [path, value] = Object.entries(pred.lte)[0] as [string, number];
        return getCharacterValue(character, path) <= value;
    }

    // Handle simple string predicates (format: "type:value")
    if (typeof predicate === 'string') {
        // Split on first colon to get type and rest
        const colonIndex = predicate.indexOf(':');
        if (colonIndex === -1) {
            // Simple flag check - check if it's in roll options
            const rollOptions = processRollOptions(character, true);
            return !!rollOptions[predicate];
        }

        const type = predicate.substring(0, colonIndex);
        const value = predicate.substring(colonIndex + 1);

        // "self:heritage:frozen-wind-kitsune" (Foxfire, Sprite's Spark): same slug as the sheet facts (activeRules)
        if (type === 'self' && value.startsWith('heritage:')) {
            const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
            return !!heritage && value === `heritage:${foundrySlug(heritage.name)}`;
        }

        // Second Blessing («different from your first one»): the first is the Champion's own pick
        if (type === 'feature' && value.startsWith('blessed-')) return character.championData?.blessingSelections?.[0] === value;

        switch (type) {
            case 'deity': {
                const rule = getDeityById(character.deityId ?? '')?.sanctification;
                return !!rule && rule.what.some(trait => value === 'primary:sanctification:' + rule.modal + ':' + trait);
            }
            case 'defense':
                // Format: "defense:light:rank:0" means light armor is untrained
                return checkDefensePredicate(character, value);
            case 'skill': {
                // Format: "skill:acrobatics:rank:2" means acrobatics is expert
                // Check if the skill in the predicate matches any of the previous choices
                return checkSkillPredicateWithChoices(character, value, previousChoices);
            }
            case 'ancestry': {
                // "ancestry:elf": the character's own ancestry (Adopted Ancestry excludes it)
                const ancestry = character.ancestryId ? getAncestryById(character.ancestryId) : undefined;
                return !!ancestry && choiceSlug(ancestry.name) === value;
            }
            case 'feat':
                // "feat:brine-may": the character has that feat (Invoke the Elements)
                return getActiveFeats(character).some(cf => {
                    const f = getFeatById(cf.featId);
                    return !!f && choiceSlug(f.name) === value;
                });
            default: {
                // Check against roll options
                const rollOptions = processRollOptions(character, true);
                if (rollOptions[predicate]) return true;
                // "<rollOption>:<value>" of an earlier choice of the same feat (Molten Wit: molten-wit:deception)
                const picked = value.slice(value.lastIndexOf(':') + 1);
                return Object.values(previousChoices || {}).includes(picked);
            }
        }
    }

    return true;
}

/**
 * Check skill proficiency predicate with access to previous choices
 * This allows predicates like "skill:acrobatics:rank:2" to be evaluated against
 * the skills selected in previous choices
 */
function checkSkillPredicateWithChoices(
    character: Character,
    value: string,
    previousChoices?: Record<string, string>
): boolean {
    // Format: "skill:acrobatics:rank:2" or "skill:athletics:rank:1"
    const parts = value.split(':');
    if (parts.length < 4) return true;
    if (parts[0] !== 'skill') return true;

    const skillName = parts[1];
    const rankType = parts[2]; // Should be "rank"
    const requiredRank = parseInt(parts[3]); // 0=untrained, 1=trained, 2=expert, 3=master, 4=legendary

    if (rankType !== 'rank') return true;

    // Check if any previous choice matches this skill
    const selectedSkills = Object.values(previousChoices || {}).filter(v => v === skillName);

    if (selectedSkills.length === 0) {
        // No previous choice selected this skill, check character's actual skill proficiency
        const skill = character.skills?.find(s =>
            s.name.toLowerCase() === skillName.toLowerCase()
        );
        if (skill) {
            const proficiencyOrder = ['untrained', 'trained', 'expert', 'master', 'legendary'];
            const currentIdx = proficiencyOrder.indexOf(skill.proficiency);
            return currentIdx >= requiredRank;
        }
        return false;
    }

    // The skill was selected in a previous choice
    // For Skill Mastery, we need to check if the character has the required rank
    // The previous choices just tell us which skills were selected, not their ranks
    const skill = character.skills?.find(s =>
        s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (skill) {
        const proficiencyOrder = ['untrained', 'trained', 'expert', 'master', 'legendary'];
        const currentIdx = proficiencyOrder.indexOf(skill.proficiency);
        return currentIdx >= requiredRank;
    }

    return false;
}

/**
 * Resolve dynamic trait references like {actor|system.details.class.trait}
 * @param trait - The trait string, potentially containing a dynamic reference
 * @param character - The character to resolve the reference against
 * @returns The resolved trait value
 */
function resolveTraitReference(trait: string, character?: Character, slotLevel?: number): string[] {
    // Check if this is a dynamic reference like {actor|system.details.class.trait}
    if (trait.includes('{actor|') && trait.includes('}')) {
        // Unresolvable references match nothing (instead of a literal "{actor|...}" trait)
        if (!character) return [];

        // Extract the path from {actor|path}
        const match = trait.match(/\{actor\|(.+)\}/);
        const path = match?.[1];
        switch (path) {
            case 'system.details.class.trait': {
                const cls = getClassById(character.classId);
                return cls ? [cls.name.toLowerCase()] : [];
            }
            case 'system.details.ancestry.trait': {
                const ancestry = character.ancestryId ? getAncestryById(character.ancestryId) : undefined;
                return ancestry ? [choiceSlug(ancestry.name)] : [];
            }
            case 'system.details.ancestry.adopted':
                return getAdoptedAncestrySlugs(character);
            case 'flags.system.kineticist.gate.one':
            case 'flags.system.kineticist.gate.two': {
                const element = getKineticistDedicationElements(character, slotLevel)[path.endsWith('.one') ? 0 : 1];
                return element ? [element] : [];
            }
            case 'kineticist.elements':
                // Custom reference: the kinetic elements the Kineticist has (Elemental Overlap: a composite impulse "that includes your element")
                return getKineticistElements(viewForClass(character, 'Kineticist'));
            case 'system.details.ancestry.versatile':
            case 'system.details.heritage.trait': {
                // A versatile heritage's trait (Changeling, Aiuvarin...)
                const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
                return heritage && !heritage.ancestrySlug ? [choiceSlug(heritage.name)] : [];
            }
        }
        return [];
    }

    return [trait];
}

/** Evolutions a surki heritage offers (its `ActiveEffectLike flags.system.surki.evolutions` values, e.g. 'glowing-wings') */
export function getSurkiEvolutions(heritageId: string | undefined): string[] {
    const rules = (heritageId && getHeritageById(heritageId)?.rules) || [];
    return rules
        .filter((r: any) => r?.key === 'ActiveEffectLike' && r.path === 'flags.system.surki.evolutions' && typeof r.value?.value === 'string')
        .map((r: any) => r.value.value as string);
}

/**
 * Automaton Enhancements the character can pick (Lesser / Greater Augmentation): the owned, active Automaton feats whose rules
 * list their Enhancement in `flags.system.automaton.enhancements.<list>`, minus those already picked by an Augmentation.
 * The pick being edited is excluded too: the caller re-adds the slot's own saved value.
 */
export function getAutomatonEnhancementOptions(character: Character | undefined, list: 'lesser' | 'greater'): string[] {
    const path = `flags.system.automaton.enhancements.${list}`;
    const taken = new Set<string>();
    const offered: string[] = [];
    const inPlay = character ? getActiveFeats(character).filter(cf => !(cf.level > character.level)) : [];
    for (const picks of getCharacterEnhancementPicks(inPlay).values()) for (const slug of picks) taken.add(slug);
    for (const cf of inPlay) {
        const feat = getFeatById(cf.featId);
        if (!feat) continue;
        for (const r of (feat.rules || []) as Array<{ key?: string; path?: string; value?: { value?: unknown } }>) {
            if (r?.key === 'ActiveEffectLike' && r.path === path && typeof r.value?.value === 'string') offered.push(r.value.value);
        }
    }
    return [...new Set(offered)].filter(slug => !taken.has(slug));
}

/**
 * Get available options for a choice
 * Evaluates predicates to filter available options if present
 * @param choice - The choice to get options for
 * @param character - Optional character for context
 * @param previousChoices - Optional map of previous choice values (flag -> value)
 * @param halfLevelBasis - Optional level used by "half-character-level" filters (the level of the slot that took the feat)
 */
/**
 * A skill feat is "associated with" a skill when one of its prerequisites asks for a rank in that skill ("trained in Arcana",
 * "expert in Nature or Occultism"); a mere mention of the word elsewhere in the text does not count.
 */
export function prerequisitesNameSkill(prerequisites: unknown[] | undefined, skill: string): boolean {
    const name = skill.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!name) return false;
    // The skill sits anywhere in the list after the rank, up to the end of that clause: "trained in Arcana, Nature, Occultism, or Religion"
    const re = new RegExp(`\\b(?:trained|expert|master|legendary)\\s+in\\s+[^;.]*?\\b${name}\\b`, 'i');
    return (prerequisites || []).some(p => re.test(typeof p === 'string' ? p : (p as { value?: string }).value ?? ''));
}

type FeatList = ReturnType<typeof getFeats>;

// Memoized slices of the feat list by (category, exact level, level ceiling), each in the original order of getFeats().
// Keyed on the identity of the getFeats() array: the loader returns the same array until the data or the custom packs
// change (then it builds a new one), so a changed dataset drops the whole cache without touching the data store.
let featSliceSource: FeatList | null = null;
let featSlices = new Map<string, FeatList>();

/**
 * The feats of `all` with the given category, exact level and level <= maxLevel (each constraint skipped when undefined),
 * in the same order as a linear `all.filter(...)`. The returned array is shared: callers must not mutate it.
 */
export function getFeatSlice(all: FeatList, category?: string, level?: number, maxLevel?: number): FeatList {
    if (category === undefined && level === undefined && maxLevel === undefined) return all;
    if (featSliceSource !== all) {
        featSliceSource = all;
        featSlices = new Map();
    }
    const key = `${category ?? '*'}|${level ?? ''}|${maxLevel ?? ''}`;
    let slice = featSlices.get(key);
    if (!slice) {
        // Narrow an already built coarser slice instead of scanning the whole list again
        const base = category !== undefined && (level !== undefined || maxLevel !== undefined)
            ? getFeatSlice(all, category)
            : all;
        slice = base.filter(f =>
            (category === undefined || f.category === category)
            && (level === undefined || f.level === level)
            && (maxLevel === undefined || f.level <= maxLevel));
        featSlices.set(key, slice);
    }
    return slice;
}

const ranks = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export function getChoiceOptions(
    choice: FeatChoice,
    character?: Character,
    previousChoices?: Record<string, string>,
    halfLevelBasis?: number
): string[] {
    let options = getChoiceOptionsBase(choice, character, previousChoices, halfLevelBasis);
    if (choice.flag === 'animalSenses' && character && (!character.senses?.includes('low-light-vision')
        || character.senseDetails?.some(s => s.type === 'low-light-vision' && s.source === 'Moonlit Chain'))) {
        options = options.filter(value => value !== 'darkvision');
    }
    // Both an explicit list (Magical Knowledge) and config:skills (Skill Mastery)
    // can require an exact starting rank. Keep the original value and order of each list.
    if (choice.baselineRank !== undefined && character) {
        const rank = ranks[choice.baselineRank];
        const eligible = new Set((character.skills ?? []).filter(s => s.proficiency === rank).map(s => s.name.toLowerCase()));
        options = options.filter(value => eligible.has(value.toLowerCase()));
    }
    // A choice that must differ from other choices of the same feat (Spell Trickster: the second feat is not the first)
    const taken = (choice.distinctFromFlags || []).map(f => previousChoices?.[f]).filter((v): v is string => !!v);
    return taken.length ? options.filter(o => !taken.some(id => choice.type === 'feat' ? featIdMatches(id, o)
        : choice.type === 'spell' ? sameSpellChoice(id, o) : id === o)) : options;
}

function archetypeIkon(character: Character, slug: string, flag: string): string | undefined {
    const entry = getOwnedFeatEntries(character).find(f => getFeatById(f.featId)?.id === slug);
    return entry && getFeatChoiceValue(entry, getFeatById(entry.featId)!, flag);
}

// Bloodline Mutation: the text fixes the first three. For variable lines keep the
// possible creature families (e.g. vampire or ghost), not unrelated ancestries.
const mutationTraits: Record<string, string[]> = {
    aberrant: ['aberration'], angelic: ['angel', 'celestial'], demonic: ['demon', 'fiend'],
    diabolic: ['devil', 'fiend'], fey: ['fey', 'nymph', 'gremlin'], nymph: ['nymph', 'fey'], psychopomp: ['psychopomp', 'monitor'],
    aesir: ['aesir', 'monitor'], elemental: ['elemental', 'air', 'earth', 'fire', 'metal', 'water', 'wood'],
    genie: ['genie', 'elemental', 'air', 'earth', 'fire', 'metal', 'water', 'wood'],
    hag: ['hag', 'humanoid', 'fey', 'fiend'], phoenix: ['beast', 'fire'],
    shadow: ['shadow', 'velstrac', 'fiend'],
    undead: ['undead', 'vampire', 'ghost', 'ghoul', 'graveknight', 'mummy', 'skeleton', 'wight', 'wraith', 'zombie', 'incorporeal'],
};
// No fixed creature family (e.g. the player's particular dragon exemplar), or no bloodline yet.
const mutationOptions = [...new Set([...Object.values(mutationTraits).flat(), 'dragon', 'beast', 'animal', 'plant', 'fungus',
    'construct', 'ooze', 'giant', 'spirit', 'shadow', 'aquatic', 'amphibious', 'astral', 'ethereal', 'arcane', 'divine',
    'occult', 'primal', 'electricity', 'acid', 'cold', 'sonic', 'void', 'vitality', 'holy', 'unholy'])];

function getChoiceOptionsBase(
    choice: FeatChoice,
    character?: Character,
    previousChoices?: Record<string, string>,
    halfLevelBasis?: number
): string[] {
    if (choice.creatureTraits) {
        const bloodline = character && getSorcererBloodline(character);
        return (bloodline && mutationTraits[bloodline] || mutationOptions).slice();
    }
    if (choice.primaryDeity) return getDeities().filter(d => d.category === 'deity').map(d => d.id);
    if (choice.saveRank !== undefined && character) {
        return (choice.options ?? []).map(o => o.value)
            .filter(key => character.saves[key as keyof Character['saves']] === ranks[choice.saveRank!]);
    }
    // Handle predefined options with predicates (like Champion Dedication armor)
    if (choice.options && Array.isArray(choice.options)) {
        if (!character) {
            // If no character provided, return all options
            return choice.options.map(o => o.value);
        }

        // Multifarious Muse (flag 'muse'): a muse other than the Bard's own
        const ownMuses = choice.flag === 'muse'
            ? [character.classSpecializationId].flat().filter((id): id is string => !!id).map(id => id.replace(/^muse[_-]/, ''))
            : [];

        // Repeatable feat, a different option each copy (Consult the Spirits): values picked by the copies already on the sheet
        // (the slot's own saved value is re-added by the caller)
        const takenByCopies = choice.distinctOwnerFeatId
            ? getOwnedFeatEntries(character).flatMap(f => {
                const owner = getFeatById(f.featId);
                return owner && owner.id === choice.distinctOwnerFeatId ? [getFeatChoiceValue(f, owner, choice.flag)] : [];
            }).filter(Boolean)
            : [];

        const firstIkon = choice.flag === 'ikon' ? archetypeIkon(character, 'exemplar-dedication', 'firstIkon') : undefined;
        // Filter options based on predicates
        const offered = choice.options
            .filter(option => option.value !== firstIkon)
            .filter(option => choice.featLevelOffset === undefined ||
                (resolveGrantedFeat(option.value)?.level ?? Infinity) <= (halfLevelBasis ?? character.level) + choice.featLevelOffset)
            .filter(option => !ownMuses.includes(option.value))
            .filter(option => !takenByCopies.includes(option.value))
            .filter(option => choice.flag !== DEVOUT_MAGIC_FLAG || !getDevoutMagicBlocked(character).includes(option.value))
            // Order Cross-Training: an order other than your own
            .filter(option => choice.flag !== HELLKNIGHT_CROSS_ORDER_FLAG || !character || option.value !== getHellknightOrder(character))
            .filter(option => {
                if (!option.predicate) return true;
                return evaluatePredicateWithChoices(character, option.predicate, previousChoices, halfLevelBasis);
            })
            .map(option => option.value);
        if (offered.length === 0 && isHeritageKeyed(choice.options) && isSpriteCharacter(character)) {
            return unlistedHeritageOptions(choice.options, previousChoices?.[choice.flag]).map(option => option.value);
        }
        return offered;
    }

    if (choice.optionsSource === 'exemplarIkons') {
        const def = choice.imbueFeat && getImbueDef(choice.imbueFeat);
        const eligible = EXEMPLAR_IKONS.filter(i => !def || (def.types.includes(i.type) && (!def.requiredIkon || def.requiredIkon === i.id)));
        if (!character) return eligible.map(i => i.id);
        // Class picks survive a class change. Only the Exemplar (also as active second class) owns them.
        const held = isExemplar(character) ? character.exemplarIkons?.selectedIkons ?? [] : [
            archetypeIkon(character, 'exemplar-dedication', 'firstIkon'), archetypeIkon(character, 'second-ikon', 'ikon'),
        ];
        const selected = eligible.filter(i => held.includes(i.id));
        return (selected.length ? selected : eligible).map(i => i.id);
    }

    if (choice.optionsSource === 'designatedWeapon') {
        if (!character) return [];
        // Aristocratic Arms: the weapons the rules allow for this pick (the second pairs with the first)
        if (choice.designatedSlot !== undefined) return aristocraticArmsOptions(character, choice.designatedSlot, previousChoices?.arms1);
        return designatedWeaponOptions(character);
    }

    if (choice.optionsSource === 'ownedWeapons') {
        const weapons = getWeapons();
        const owned = shownEquipment(character?.equipment)
            .map(item => weapons.find(w => w.id === item.id))
            .filter((w): w is NonNullable<typeof w> => !!w)
            .map(w => choiceSlug(w.name));
        return [...new Set(owned)];
    }

    if (choice.optionsSource === 'surkiEvolutions') {
        return getSurkiEvolutions(character?.heritageId);
    }

    if (choice.optionsSource === 'automatonEnhancements') {
        return getAutomatonEnhancementOptions(character, choice.enhancementList ?? 'lesser');
    }

    if (choice.optionsSource === 'splinterDomains') {
        const others = (choice.distinctFromFlags ?? []).map(f => previousChoices?.[f] ?? '');
        return character ? splinterOptions(character, others) : [];
    }
    if (choice.optionsSource === 'deityDomains') {
        if (!character) return Object.keys(DOMAINS);
        const taken = getSelectedDomains(character);
        return getDeityDomainIds(character).filter(d => !taken.includes(d));
    }

    if (choice.optionsSource === 'deityAlternateDomains') {
        return character ? getAlternateDomainOptions(character) : Object.keys(DOMAINS);
    }

    if (choice.optionsSource === 'syncretismDeities') {
        return getDeities().filter(d => d.id !== character?.deityId).map(d => d.id);
    }

    if (choice.optionsSource === 'syncretismBenefit') {
        return character ? getSyncretismBenefitOptions(character, previousChoices?.syncretismDeity, getSelectedDomains(character)) : [];
    }

    if (choice.optionsSource === 'ownedClericDomains') {
        return character ? getAdvancedDomainOptions(character) : Object.keys(DOMAINS);
    }

    if (choice.optionsSource === 'oracleDomains') {
        return getOracleDomainOptions(character, choice.flag);
    }

    if (choice.optionsSource === 'archetypeDomains') {
        return getArchetypeDomainOptions(character, choice.flag);
    }

    switch (choice.type) {
        case 'skill': {
            // Return all skill names (restricted to trained skills when the feat requires it)
            const baseNames = skills.map(s => s.name);
            if (choice.requireUntrained && character) {
                const trainedNames = new Set((character.skills || [])
                    .filter(s => s.proficiency !== 'untrained')
                    .map(s => s.name.toLowerCase()));
                return baseNames.filter(n => !trainedNames.has(n.toLowerCase()));
            }
            if ((choice.requireTrained || choice.baselineRank) && character) {
                const trained = (character.skills || []).filter(s => s.proficiency !== 'untrained'
                    && !(choice.raisesRank && hasFixedRankLore(character, s.name)));
                const trainedNames = new Set(trained.map(s => s.name.toLowerCase()));
                const base = baseNames.filter(n => trainedNames.has(n.toLowerCase()));
                const lores = trained.filter(s => /\blore$/i.test(s.name) && !baseNames.includes(s.name)).map(s => s.name);
                return [...base, ...lores];
            }
            return baseNames;
        }

        case 'feat': {
            // Return feat IDs matching the filter
            const allFeats = getFeats();
            let filteredFeats = allFeats;

            if (choice.filter) {
                // Category / exact level / level ceiling: all ANDed, so they collapse into one memoized slice of the feat list
                // (see getFeatSlice) instead of a full scan per request; the other filters below run on that slice
                let maxLevel: number | undefined = choice.filter.maxLevel;
                const capLevel = (n: number) => { maxLevel = maxLevel === undefined ? n : Math.min(maxLevel, n); };
                if (choice.filter.maxLevelHalfCharacterLevel && character) {
                    // "Half your character level" is the level of the slot that took the feat (halfLevelBasis), not the current level
                    capLevel(Math.floor((halfLevelBasis ?? character.level) / 2));
                }
                if (choice.filter.maxAtSlotLevel && character) {
                    capLevel(halfLevelBasis ?? character.level);
                }
                if (choice.filter.belowSlotLevel && character) {
                    // "Lower than the level at which you selected this feat": the slot level, not the current level
                    capLevel((halfLevelBasis ?? character.level) - 1);
                }
                filteredFeats = getFeatSlice(allFeats, choice.filter.category || undefined, choice.filter.level, maxLevel);
                const featTraits = (f: { traits: string[] }) => f.traits.map(t => t.toLowerCase());
                if (choice.filter.excludeTraits?.length) {
                    const banned = choice.filter.excludeTraits.map(t => t.toLowerCase());
                    filteredFeats = filteredFeats.filter(f => !featTraits(f).some(t => banned.includes(t)));
                }
                if (choice.filter.ownImpulses && character) {
                    const elements = getKineticistDedicationElements(character, halfLevelBasis);
                    filteredFeats = filteredFeats.filter(f => hasImpulseElements(f.traits, elements));
                }
                if (choice.filter.skillPrereq?.length) {
                    const names = choice.filter.skillPrereq;
                    filteredFeats = filteredFeats.filter(f => names.some(n => prerequisitesNameSkill(f.prerequisites, n)));
                }
                if (choice.filter.archetype) {
                    const archetype = choice.filter.archetype;
                    filteredFeats = filteredFeats.filter(f => !isArchetypeDedication(f)
                        && isFeatOfArchetype(f, archetype, { character, level: halfLevelBasis }));
                }
                if (choice.filter.allTraits && choice.filter.allTraits.length > 0) {
                    // Resolve dynamic trait references like {actor|system.details.class.trait}.
                    // The atoms of the filter are ANDed: Multitalented wants dedication AND multiclass, not either
                    // (an atom that resolves to nothing matches no feat, as before)
                    const required = choice.filter.allTraits.map(trait => resolveTraitReference(trait, character, halfLevelBasis).map(t => t.toLowerCase()));
                    filteredFeats = filteredFeats.filter(f => {
                        const have = featTraits(f);
                        return required.every(options => options.some(t => have.includes(t)));
                    });
                }
                if (choice.filter.orTraits?.length || choice.filter.orNotTraits?.length) {
                    const resolve = (trait: string) => resolveTraitReference(trait, character, halfLevelBasis).map(t => t.toLowerCase());
                    const anyOf = choice.filter.orTraits?.flatMap(resolve) ?? [];
                    const absent = choice.filter.orNotTraits?.map(resolve) ?? [];
                    filteredFeats = filteredFeats.filter(f => {
                        const have = featTraits(f);
                        return anyOf.some(t => have.includes(t)) || absent.some(group => group.length && !group.some(t => have.includes(t)));
                    });
                }
                if (!choice.filter.allTraits?.length && !choice.filter.orTraits?.length && choice.filter.traits && choice.filter.traits.length > 0) {
                    // Hand-built filters that only set `traits` keep the legacy any-of reading
                    const anyOf = choice.filter.traits.flatMap(trait => resolveTraitReference(trait, character, halfLevelBasis));
                    filteredFeats = filteredFeats.filter(f => anyOf.some(trait => featTraits(f).includes(trait.toLowerCase())));
                }
            }

            // Note: We don't filter skill feats based on previous choices here
            // Users should see ALL available skill feats to choose from
            // The skill ranks from previous choices are applied separately

            // Repeatable feat, a different feat each copy (Elemental Overlap): feats picked by the other copies are not offered
            // (the slot's own saved value is re-added by the caller)
            if (choice.distinctOwnerFeatId && character) {
                const takenFeats = getOwnedFeatEntries(character).flatMap(f => {
                    const owner = getFeatById(f.featId);
                    return owner && owner.id === choice.distinctOwnerFeatId ? [getFeatChoiceValue(f, owner, choice.flag)] : [];
                }).filter(Boolean);
                filteredFeats = filteredFeats.filter(f => !takenFeats.includes(f.id) && !takenFeats.includes(f.rawId));
            }

            return filteredFeats.map(f => f.id);
        }

        case 'spell': {
            if (choice.classSpell === 'parallel-breakthrough') return character ? getParallelBreakthroughOptions(character).map(choiceSlug) : [];
            if (choice.classSpell === 'diverse-mystery') return character ? getOtherMysteryRevelationOptions(character).map(o => o.spellId) : [];
            // Return slugs if explicitly provided
            if (choice.filter?.slugs && choice.filter.slugs.length > 0) {
                return choice.filter.slugs;
            }

            return getSpells().filter(s => fitsSpellChoice(choice, s)).map(s => s.id);
        }

        case 'string':
        case 'ability':
        case 'number': {
            // For predefined options, return values
            // Use type assertion as TypeScript over-narrows due to switch exhaustiveness
            const opts = choice.options as FeatChoiceOption[] | undefined;
            if (opts && Array.isArray(opts)) {
                return opts.map(o => o.value);
            }
            return [];
        }

        default:
            return [];
    }
}

/**
 * Get the display name for a choice value
 */
export function getChoiceDisplayValue(
    value: string,
    choice: FeatChoice
): string {
    // First check if this value is in the predefined options
    if (choice.options && Array.isArray(choice.options)) {
        const option = choice.options.find(o => o.value === value);
        if (option) {
            // Handle undefined label
            if (!option.label) {
                // Feat options given as compendium uuids (Molten Wit, Corpse Stitcher): the feat name
                return value.startsWith('Compendium.') ? value.split('.').pop() || value : value;
            }
            // Convert PF2E localization keys to readable names
            // e.g., "PF2E.Actor.Character.Proficiency.Defense.LightShort" -> "Light Armor"
            if (option.label.includes('.')) {
                const parts = option.label.split('.');
                // «…NobleHouse.Jeggare.Label»: the last part is the suffix «Label», the name is the one before it
                const lastPart = parts[parts.length - 1] === 'Label' && parts.length > 1 ? parts[parts.length - 2] : parts[parts.length - 1];
                // Capitalize and format
                return lastPart
                    .replace(/([A-Z])/g, ' $1')
                    .replace(/^./, str => str.toUpperCase())
                    .trim();
            }
            return option.label;
        }
    }

    if (choice.optionsSource === 'exemplarIkons') {
        return getIkonById(value)?.name || value;
    }

    if (choice.optionsSource === 'ownedWeapons') {
        return getWeapons().find(w => choiceSlug(w.name) === value)?.name || value;
    }

    if (choice.optionsSource === 'automatonEnhancements') {
        const feat = getFeats().find(f => f.traits?.includes('automaton') && choiceSlug(f.name) === value);
        return feat?.name ?? value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }

    if (choice.optionsSource === 'surkiEvolutions') {
        return value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }

    if (choice.optionsSource === 'syncretismDeities') {
        const d = getDeityById(value);
        return d?.name ?? value;
    }

    if (choice.optionsSource === 'syncretismBenefit') {
        if (value === SYNCRETISM_FAVORED_WEAPON) return 'Favored weapon';
        return DOMAINS[value]?.name ?? value;
    }

    if (choice.optionsSource?.endsWith('Domains')) {
        const d = DOMAINS[value];
        return d ? d.name : value;
    }

    switch (choice.type) {
        case 'skill': {
            const skill = skills.find(s => s.name === value || s.name.toLowerCase() === value.toLowerCase());
            return skill?.name || value;
        }

        case 'feat': {
            const allFeats = getFeats();
            const feat = allFeats.find(f => f.id === value);
            return feat?.name || value;
        }

        case 'spell': {
            // Look up the spell by ID and return its name
            const spell = getSpellById(value) ?? getSpellBySlug(value);
            return spell?.name || value;
        }

        case 'ability':
            // Capitalize ability score
            return value.toUpperCase();

        default:
            return value;
    }
}

/**
 * Pending choice information for feats with level-gated choices
 */
export interface PendingFeatChoice {
    featName: string;
    featId: string;
    choicePrompt: string;
    choiceFlag: string;
    requiredLevel: number;
    currentLevel: number;
}

/**
 * Detect pending choices for feats with level-gated selections
 * This handles feats like Basic Captivator Spellcasting where:
 * - 1st-rank spell at level 4
 * - 2nd-rank spell at level 6
 * - 3rd-rank spell at level 8
 *
 * When the character reaches level 6 or 8, they need to be notified to choose additional spells.
 */
export function getPendingFeatChoices(character: Character): PendingFeatChoice[] {
    const pending: PendingFeatChoice[] = [];

    if (!character.feats) return pending;

    const allFeats = getFeats();

    for (const charFeat of getActiveFeats(character)) {
        // Only process feats the character has already taken
        if (charFeat.level > character.level) continue;

        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) {
            console.log('[getPendingFeatChoices] Feat not found:', {
                charFeatId: charFeat.featId,
                charFeatLevel: charFeat.level,
                searchedIn: `allFeats (${allFeats.length} total)`,
            });
            continue;
        }
        if (!feat.rules) {
            console.log('[getPendingFeatChoices] Feat has no rules:', {
                featName: feat.name,
                featId: feat.id,
                featRawId: feat.rawId,
            });
            continue;
        }

        // Parse choices for this feat
        const featChoices = parseFeatChoices(feat);

        // Build a map of which choices have already been made
        const madeChoices = new Set<string>();
        if (charFeat.choiceMap) {
            Object.keys(charFeat.choiceMap).forEach(key => {
                // The key format is "{featId}_{flag}_{index}"
                // Extract the flag from the key (second to last element when split by '_')
                // Note: featId could be a UUID (no underscores) or a slug (with hyphens, not underscores)
                const parts = key.split('_');
                if (parts.length >= 2) {
                    // The flag is the second-to-last element
                    // Format: {featId}_{flag}_{index}
                    // For UUID keys like "QhKLXGJPLZaX1qDp_spell4_0", parts = ["QhKLXGJPLZaX1qDp", "spell4", "0"]
                    // For slug keys like "expert-captivator-spellcasting_spell4_0", parts = ["expert-captivator-spellcasting", "spell4", "0"]
                    const flag = parts[parts.length - 2];
                    madeChoices.add(flag);
                }
            });
        }

        console.log('[getPendingFeatChoices] Checking feat for pending choices:', JSON.stringify({
            charFeatName: feat.name,
            charFeatId: charFeat.featId,
            charFeatLevel: charFeat.level,
            characterLevel: character.level,
            featChoices: featChoices.map(c => ({ flag: c.flag, minLevel: c.minLevel, prompt: c.prompt })),
            madeChoices: Array.from(madeChoices),
            choiceMapKeys: charFeat.choiceMap ? Object.keys(charFeat.choiceMap) : [],
            choiceMap: charFeat.choiceMap,
        }, null, 2));

        // Check each choice to see if it's pending
        for (const choice of featChoices) {
            console.log('[getPendingFeatChoices] Checking choice:', JSON.stringify({
                flag: choice.flag,
                minLevel: choice.minLevel,
                hasMinLevel: choice.minLevel !== undefined,
                levelCheck: choice.minLevel !== undefined && character.level >= choice.minLevel,
                alreadyMade: madeChoices.has(choice.flag),
            }, null, 2));

            // Skip choices without minLevel (not level-gated)
            if (choice.minLevel === undefined) {
                console.log(`[getPendingFeatChoices] Skipped ${choice.flag}: no minLevel`);
                continue;
            }

            // Skip if the character hasn't reached the required level yet
            if (character.level < choice.minLevel) {
                console.log(`[getPendingFeatChoices] Skipped ${choice.flag}: level ${character.level} < ${choice.minLevel}`);
                continue;
            }

            // Skip if this choice has already been made
            if (madeChoices.has(choice.flag)) {
                console.log(`[getPendingFeatChoices] Skipped ${choice.flag}: already made`);
                continue;
            }

            console.log(`[getPendingFeatChoices] Adding ${choice.flag} to pending!`);

            // This choice is pending!
            pending.push({
                featName: feat.name,
                featId: feat.id,
                choicePrompt: choice.prompt,
                choiceFlag: choice.flag,
                requiredLevel: choice.minLevel,
                currentLevel: character.level,
            });
        }
    }

    // Sort by required level (lower levels first)
    pending.sort((a, b) => a.requiredLevel - b.requiredLevel);

    console.log('[getPendingFeatChoices] Final pending array:', JSON.stringify(pending, null, 2));
    console.log('[getPendingFeatChoices] Pending count:', pending.length);

    return pending;
}

/**
 * Check if a character has any pending feat choices
 */
export function hasPendingFeatChoices(character: Character): boolean {
    return getPendingFeatChoices(character).length > 0;
}
