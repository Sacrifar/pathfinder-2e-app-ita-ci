/**
 * Feats granted by the heritage and the background (GrantItem rules, static or resolved from
 * `character.heritageChoices` / `character.backgroundChoices`), the adopted ancestry, and the
 * ChoiceSets of heritages/backgrounds that the player picks in the choice modal.
 *
 * Like backgroundSkillFeat.ts, the granted entries are rebuilt on every recalculation, so changing
 * the heritage, the background or one of their choices swaps them. Nothing depends on the level.
 */

import type { Character, CharacterFeat } from '../types';
import { getEffectiveFeats, isInactiveArchetypeFeat } from './featSlotUsage';
import { BACKGROUND_GRANT_PREFIX, HERITAGE_GRANT_PREFIX, isPlayerCopy } from './redundantFeatCopies';
import { isRepeatableFeat } from './repeatableFeat';
import { getAncestries, getBackgrounds, getFeatById, getFeats, getHeritageById, type LoadedFeat } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate, foundrySlug, getActiveRules, heritageGrantedStrikeFeatures, resolveSelectionRef } from './activeRules';
import { defaultChoiceFlag, getFeatChoiceValue, grantedItemType } from './featChoiceParsing';
import { activeChoiceSets } from './activeChoiceSets';

export { BACKGROUND_GRANT_PREFIX, HERITAGE_GRANT_PREFIX };

/**
 * The player's own copies of a non-repeatable feat that are already in play at level 1, the level of an origin's grant: each one
 * stands for one grant of the origin. A copy taken higher up does not (builder invariant: at level 1 it is not there yet), so the
 * origin gives its own and the player's row says another feat can be chosen. A repeatable feat is never covered.
 */
export function playerCopiesAtLevelOne(character: Character, feats: readonly CharacterFeat[], featId: string): number {
    const feat = getFeatById(featId);
    if (!feat || isRepeatableFeat(feat)) return 0;
    return feats.filter(f => isPlayerCopy(f) && (f.level ?? 1) <= 1 && getFeatById(f.featId)?.id === feat.id
        && !isInactiveArchetypeFeat(character, f)).length;
}

/** True when the entry carries a pick the player made: such a grant stays even when another copy stands for it */
export const entryHasChoices = (f: CharacterFeat) => !!f.choices?.some(Boolean) || Object.values(f.choiceMap ?? {}).some(Boolean);

let featsByName: Map<string, LoadedFeat> | undefined;

/**
 * The feat a GrantItem uuid points to: "Compendium.pf2e.feats-srd.Item.<name or _id>" or a bare feat id.
 * Undefined for anything that is not a feat (actions, conditions, spells, effects) or does not resolve.
 */
export function resolveGrantedFeat(uuid: string | undefined): LoadedFeat | undefined {
    if (!uuid || uuid.includes('{') || grantedItemType(uuid) !== 'feat') return undefined;
    const m = /^Compendium\.pf2e\.feats-srd\.(?:Item\.)?(.+)$/.exec(uuid);
    const ref = m ? m[1] : uuid;
    if (!featsByName) featsByName = new Map(getFeats().map(f => [f.name.toLowerCase(), f]));
    return getFeatById(ref) ?? featsByName.get(ref.toLowerCase());
}

/**
 * The ancestry the feat that granted this Adopted Ancestry fixes (`preselectChoices` of its GrantItem: Elemental Existence → oread). A sheet saved before the
 * data's typo was corrected holds the granted entry with no pick: read here, never written back (the entry is the feat's own, removed with it).
 */
export function grantedAncestryPreset(entry: CharacterFeat): string | undefined {
    const parent = entry.grantedBy ? getFeatById(entry.grantedBy) : undefined;
    const rules = (parent?.rules ?? []) as Array<{ key?: string; uuid?: unknown; preselectChoices?: Record<string, unknown> }>;
    for (const rule of rules) {
        const preset = rule.key === 'GrantItem' && typeof rule.uuid === 'string' && resolveGrantedFeat(rule.uuid)?.name === 'Adopted Ancestry' ? rule.preselectChoices?.ancestry : undefined;
        if (typeof preset === 'string' && preset) return preset;
    }
    return undefined;
}

/** Ancestry slugs the character counts as through Adopted Ancestry (active feats only). */
export function getAdoptedAncestrySlugs(character: Character): string[] {
    const out: string[] = [];
    for (const cf of getEffectiveFeats(character)) {
        const feat = getFeatById(cf.featId);
        if (!feat || feat.name !== 'Adopted Ancestry') continue;
        const value = getFeatChoiceValue(cf, feat, 'ancestry') || grantedAncestryPreset(cf);
        if (!value) continue;
        // Values are slugs (slugsAsValues); accept an ancestry id too
        const byId = getAncestries().find(a => a.id === value);
        const slug = byId ? foundrySlug(byId.name) : value.toLowerCase();
        if (!out.includes(slug)) out.push(slug);
    }
    return out;
}

/** A sprite, by ancestry or by Adopted Ancestry: whose unlisted heritage still has a spark (Sprite's Spark) */
export function isSpriteCharacter(character: Character): boolean {
    const ancestry = getAncestries().find(a => a.id === character.ancestryId);
    return (!!ancestry && foundrySlug(ancestry.name) === 'sprite') || getAdoptedAncestrySlugs(character).includes('sprite');
}

/**
 * Ancestries the character counts as: the adopted one (Adopted Ancestry) and the ones a versatile heritage says it counts as (`ActiveEffectLike
 * system.details.ancestry.countsAs`: Aiuvarin counts as an elf, Dromaar as an orc). Their ancestry feats are available too (lotto F3).
 */
export function getCountedAncestrySlugs(character: Character): string[] {
    const out = getAdoptedAncestrySlugs(character);
    for (const { rule, source } of getActiveRules(character, ['ActiveEffectLike'])) {
        if (source.kind !== 'heritage' || rule.path !== 'system.details.ancestry.countsAs' || typeof rule.value !== 'string') continue;
        const slug = rule.value.toLowerCase();
        if (slug && !slug.includes('{') && !out.includes(slug)) out.push(slug);
    }
    return out;
}

/** Feat ids (slugs) granted by the active GrantItem rules of the heritage or the background. */
function grantedFeatIdsFrom(character: Character, kind: 'heritage' | 'background', skip: (feat: LoadedFeat, rule: Record<string, unknown>) => boolean): string[] {
    const rules = getActiveRules(character, ['GrantItem']).filter(r => r.source.kind === kind);
    if (rules.length === 0) return [];
    const facts = buildSheetFacts(character);
    const out: string[] = [];
    for (const { rule, selections } of rules) {
        if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const uuid = resolveSelectionRef(rule.uuid, selections);
        const feat = typeof uuid === 'string' ? resolveGrantedFeat(uuid) : undefined;
        if (!feat || skip(feat, rule)) continue;
        out.push(feat.id);
    }
    return out;
}

/** Feats the current heritage grants (Ambitious Human -> Fleet, Nine Lives -> Diehard, choice-based grants). */
export function getHeritageGrantedFeatIds(character: Character): string[] {
    return grantedFeatIdsFrom(character, 'heritage', () => false);
}

/**
 * Feats the current background grants through its rules (Corpse Stitcher's feat choice, Brevic Noble lineage,
 * Beast Seeker...). The fixed background feat (system.items, added on selection) and the skill-dependent feat
 * (backgroundSkillFeat.ts) are handled elsewhere and skipped here.
 */
export function getBackgroundGrantedFeatIds(character: Character): string[] {
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    if (!background) return [];
    const skillRollOption = (background.rules || []).find(r => r.key === 'ChoiceSet' && r.flag === 'skill')?.rollOption;
    return grantedFeatIdsFrom(character, 'background', (feat, rule) => {
        if (background.featIds.includes(feat.id)) return true;
        const pred = Array.isArray(rule.predicate) ? rule.predicate : [];
        return typeof skillRollOption === 'string' && pred.some(p => typeof p === 'string' && p.startsWith(`${skillRollOption}:`));
    });
}

/** Junk left by older versions: unresolved dynamic grants (`feat}`) and non-feat grants (`quickened`). */
function isJunkGrantedFeat(f: CharacterFeat): boolean {
    if (/[{}]/.test(f.featId)) return true;
    return f.source === 'bonus' && !!f.grantedBy && !!getFeatById(f.grantedBy) && !getFeatById(f.featId);
}

/**
 * Rebuild the feats granted by the heritage and the background, drop heritage feats of a previous heritage
 * and junk granted entries. Entries that stay keep their own choices. Pure: returns the same object when
 * nothing changes.
 */
export function ensureOriginGrantedFeats(character: Character): Character {
    // feats-grezzo: rigenera le voci concesse da retaggio/background sulla lista completa (riscrive la lista)
    const feats = character.feats || [];
    const heritageTag = character.heritageId ? HERITAGE_GRANT_PREFIX + character.heritageId : undefined;
    const backgroundTag = character.backgroundId ? BACKGROUND_GRANT_PREFIX + character.backgroundId : undefined;
    const isOriginGrant = (f: CharacterFeat) =>
        !!f.grantedBy && (f.grantedBy.startsWith(HERITAGE_GRANT_PREFIX) || f.grantedBy.startsWith(BACKGROUND_GRANT_PREFIX));

    const kept = feats.filter(f => {
        if (isOriginGrant(f) || isJunkGrantedFeat(f)) return false;
        // Feat picked through a heritage ChoiceSet (Ancient Elf, Versatile Human) of another heritage
        if (f.source === 'heritage' && f.grantedBy && f.grantedBy !== character.heritageId) return false;
        return true;
    });

    const pool = feats.filter(isOriginGrant);
    const take = (featId: string, tag: string, make: () => CharacterFeat): CharacterFeat => {
        const i = pool.findIndex(f => f.featId === featId && f.grantedBy === tag);
        return i >= 0 ? pool.splice(i, 1)[0] : make();
    };
    const granted: CharacterFeat[] = [];
    const used = new Map<string, number>();
    /** One grant of a player's level-1 copy; a stored grant with a pick of its own stays anyway */
    const coveredByPlayer = (featId: string, tag: string): boolean => {
        if ((used.get(featId) ?? 0) >= playerCopiesAtLevelOne(character, feats, featId)) return false;
        if (pool.some(f => f.featId === featId && f.grantedBy === tag && entryHasChoices(f))) return false;
        used.set(featId, (used.get(featId) ?? 0) + 1);
        return true;
    };
    if (heritageTag) {
        for (const featId of getHeritageGrantedFeatIds(character)) {
            if (coveredByPlayer(featId, heritageTag)) continue;
            granted.push(take(featId, heritageTag, () => ({ featId, level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: heritageTag })));
        }
    }
    if (backgroundTag) {
        const fromHeritage = new Set(granted.map(f => f.featId));
        for (const featId of getBackgroundGrantedFeatIds(character)) {
            const feat = getFeatById(featId);
            // Two origins, one non-repeatable feat: the heritage's entry stands for both, in whatever order they were chosen
            if (fromHeritage.has(featId) && feat && !isRepeatableFeat(feat)) continue;
            if (coveredByPlayer(featId, backgroundTag)) continue;
            granted.push(take(featId, backgroundTag, () => ({ featId, level: 1, source: 'bonus', slotType: 'skill', grantedBy: backgroundTag })));
        }
    }

    const next = [...kept, ...granted];
    if (next.length === feats.length && next.every(f => feats.includes(f))) return character;
    return { ...character, feats: next };
}

// ---------------------------------------------------------------------------
// Heritage / background ChoiceSets offered in the choice modal
// ---------------------------------------------------------------------------

export interface OriginChoiceOption {
    value: string;
    /** Foundry label (localization key or plain text) or the granted feat's name */
    label: string;
    featId?: string;
}

export interface OriginChoice {
    flag: string;
    prompt?: string;
    options: OriginChoiceOption[];
    /** Only shown when this predicate holds for the current picks (Magical Experiment: resistant-skin -> energy) */
    predicate?: unknown;
    rollOption?: string;
}

/**
 * ChoiceSets of the heritage or background with a fixed option list (the ones `activeRules` reads from
 * `heritageChoices` / `backgroundChoices`). Background 'skill' ChoiceSets keep their own picker
 * (backgroundSkillChoice) and are skipped. Object options ({ feat, skill }) use their JSON as value.
 */
export function getOriginChoices(kind: 'heritage' | 'background', id: string | undefined): OriginChoice[] {
    if (!id) return [];
    const source = kind === 'heritage' ? getHeritageById(id) : getBackgrounds().find(b => b.id === id);
    const rules = source?.rules;
    if (!source || !Array.isArray(rules)) return [];
    const out: OriginChoice[] = [];
    // + the ChoiceSets of the ancestry features the heritage grants (Awakened Animal: Animal Attack), under the flag of the feature's own name
    const granted = kind === 'heritage' ? heritageGrantedStrikeFeatures(id) : [];
    const sets = [{ name: source.name, rules: rules as Array<Record<string, unknown>> },
        ...granted.map(f => ({ name: f.name, rules: (f.rules ?? []) as Array<Record<string, unknown>> }))]
        .flatMap(owner => owner.rules.map(r => ({ r, owner: owner.name })));
    for (const { r, owner } of sets) {
        if (r.key !== 'ChoiceSet' || !Array.isArray(r.choices)) continue;
        const flag = typeof r.flag === 'string' ? r.flag : defaultChoiceFlag(owner);
        if (kind === 'background' && flag === 'skill') continue;
        const options: OriginChoiceOption[] = [];
        for (const c of r.choices as Array<{ value?: unknown; label?: unknown }>) {
            if (c?.value === undefined || c.value === null) continue;
            const value = typeof c.value === 'string' ? c.value : JSON.stringify(c.value);
            const featRef = typeof c.value === 'string' ? c.value : (c.value as { feat?: unknown }).feat;
            // Only a compendium reference names a feat: a plain value may be spelled like one (the sense «thoughtsense»)
            const feat = typeof featRef === 'string' && featRef.startsWith('Compendium.') ? resolveGrantedFeat(featRef) : undefined;
            const label =typeof c.label === 'string' ? c.label : feat?.name ?? value;
            options.push({ value, label, featId: feat?.id });
        }
        if (options.length === 0) continue;
        out.push({
            flag,
            prompt: typeof r.prompt === 'string' ? r.prompt : undefined,
            options,
            predicate: r.predicate,
            rollOption: typeof r.rollOption === 'string' ? r.rollOption : undefined,
        });
    }
    return out;
}

/**
 * Choices visible for the given picks: a ChoiceSet whose predicate names another ChoiceSet's roll option
 * ("magical-experiment:resistant-skin") is shown only when that pick is made; other predicates are kept.
 */
export function visibleOriginChoices(choices: OriginChoice[], picks: Record<string, string>): OriginChoice[] {
    return activeChoiceSets(choices, picks);
}
