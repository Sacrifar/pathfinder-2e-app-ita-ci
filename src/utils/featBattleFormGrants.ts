/**
 * The feats (and heritages) in effect that open a form of the catalog without a spell (data/featBattleForms.ts), read by the Form tab
 * (battleFormTab.ts: sources, ranks, picks), by the view (battleFormView.ts: own AC) and by the activation (battleFormState.ts:
 * a Change Shape form has no expiry).
 *
 * Every grant carries `grantedBy`, the English name of the feat or heritage that gives it: the tab saves it in the selection and in
 * the form state, so the view knows WHICH feat the form comes from (Rat Form and Critter Shape both give a 1st-rank pest form).
 */

import type { Character } from '../types/character';
import type { BattleFormDef } from '../data/battleForms';
import { FEAT_BATTLE_FORMS, HERITAGE_BATTLE_FORMS, type FeatBattleFormGrant, type InnateFormStatistics } from '../data/featBattleForms';
import { hasSpellOutsideInnates } from './characterSpellIds';
import { getFeatById, getHeritageById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue } from './featChoiceParsing';

/** A grant of a feat or heritage the character has, with the name of its source */
export interface ActiveFeatGrant extends FeatBattleFormGrant {
    /** English name of the feat or heritage */
    grantedBy: string;
}

/** English names of the feats in effect (slug and Foundry _id both resolve; a feat above the current level does not count: builder invariant) */
export function effectiveFeatNames(character: Character): Set<string> {
    const feats = new Set<string>();
    for (const f of getEffectiveFeats(character)) {
        const feat = getFeatById(f.featId);
        if (feat) feats.add(feat.name);
    }
    return feats;
}

/**
 * Animal Form variant of each barbarian instinct animal (Animal Instincts table, `barbarianInstinctChoice.animal`): the wolf is the canine
 * form. The animals Animal Form does not have (ant, bat, bird, dinosaurs, scorpion, spider, wasp) get no variant: every form is offered and
 * the player picks the closest one (Animal Rage's text names no fallback).
 */
const INSTINCT_ANIMAL_VARIANT: Record<string, string> = {
    ape: 'Ape', bear: 'Bear', bull: 'Bull', cat: 'Cat', crab: 'Crab', crocodile: 'Crocodile', deer: 'Deer', frog: 'Frog',
    orca: 'Orca', seal: 'Seal', shark: 'Shark', snake: 'Snake', wolf: 'Canine',
};

/** The grant with `instinctAnimal` resolved into the variant of the character's animal (read straight from the character: no barbarian module here) */
function withInstinctVariant(grant: FeatBattleFormGrant, character: Character): FeatBattleFormGrant {
    if (!grant.instinctAnimal) return grant;
    const variant = INSTINCT_ANIMAL_VARIANT[character.barbarianInstinctChoice?.animal ?? ''];
    return variant ? { ...grant, variants: [variant] } : grant;
}

/**
 * The grants of data/featBattleForms.ts of the character's feats in effect and of their heritage, at the current level. A grant tied to
 * a pick of its feat (Animal Shape's chosen form) counts only when the pick is that one; with no pick saved yet, every option counts.
 */
export function activeFeatGrants(character: Character, feats: Set<string> = effectiveFeatNames(character)): ActiveFeatGrant[] {
    const out: ActiveFeatGrant[] = [];
    const level = character.level ?? 1;
    const keep = (grant: FeatBattleFormGrant) => level >= (grant.minLevel ?? 0) && level <= (grant.maxLevel ?? Infinity) && (!grant.withFeat || feats.has(grant.withFeat))
        // The feat casts the spell itself: a source of its own only when the 'spell' source is also another spell (see innateFormStatistics)
        && (!grant.innateStatistics || hasSpellOutsideInnates(character, grant.family));
    const seen = new Set<string>();
    for (const owned of getEffectiveFeats(character)) {
        const feat = getFeatById(owned.featId);
        const grants = feat ? FEAT_BATTLE_FORMS[feat.name] : undefined;
        if (!feat || !grants || seen.has(feat.name)) continue;
        seen.add(feat.name);
        for (const grant of grants) {
            if (!keep(grant)) continue;
            if (grant.pick) {
                const picked = getFeatChoiceValue(owned, feat, grant.pick.flag);
                if (picked && picked !== grant.pick.value) continue;
            }
            out.push({ ...withInstinctVariant(grant, character), grantedBy: feat.name });
        }
    }
    const heritage = character.heritageId ? getHeritageById(character.heritageId)?.name : undefined;
    for (const grant of (heritage && HERITAGE_BATTLE_FORMS[heritage]) || []) {
        if (keep(grant)) out.push({ ...grant, grantedBy: heritage! });
    }
    return out;
}

/** The grant gives this form (its family, and its variant when the grant names variants) */
export function grantCovers(grant: FeatBattleFormGrant, def: Pick<BattleFormDef, 'family' | 'variant'>): boolean {
    return grant.family === def.family && (!grant.variants || (!!def.variant && grant.variants.includes(def.variant)));
}

/** The grants that give this form at this rank (a grant with `upToMaxRank` covers every rank); only those of `grantedBy` when it is given */
export function featGrantsFor(character: Character, def: Pick<BattleFormDef, 'family' | 'variant'>, rank: number, grantedBy?: string): ActiveFeatGrant[] {
    return activeFeatGrants(character).filter(g => grantCovers(g, def) && (g.upToMaxRank || g.rank === rank) && (!grantedBy || g.grantedBy === grantedBy));
}

/**
 * The statistics a feat gives to this casting of the form, in place of the spell's (undefined = the spell's own). Source 'feat': the picked
 * feat's. Source 'spell': those of an owned feat, only when the character has the spell as innate alone, so the casting is the feat's.
 */
export function innateFormStatistics(
    character: Character, def: Pick<BattleFormDef, 'family' | 'variant'>,
    selection: { source: string; rank: number; grantedBy?: string }, picks: Record<string, string>,
): InnateFormStatistics | undefined {
    const grants = selection.source === 'feat'
        ? featGrantsFor(character, def, selection.rank, selection.grantedBy)
        : selection.source === 'spell' && !hasSpellOutsideInnates(character, def.family)
            ? [...effectiveFeatNames(character)].flatMap(name => FEAT_BATTLE_FORMS[name] ?? []).filter(g => grantCovers(g, def))
            : [];
    return grants.map(g => g.innateStatistics).find(s => !!s && picks[s.choice.flag] === s.choice.value);
}

/**
 * The feats and heritages that give this form at this rank through the 'feat' source, in a stable order: the feat named like the form's
 * family first (Rampaging Form, Spirit Guide Form), then the grants of data/featBattleForms.ts. The tab saves the first one.
 */
export function featFormSources(character: Character, def: Pick<BattleFormDef, 'family' | 'variant' | 'rank'>, rank: number): string[] {
    const names: string[] = [];
    if (rank === def.rank && effectiveFeatNames(character).has(def.family)) names.push(def.family);
    for (const g of featGrantsFor(character, def, rank)) if (!names.includes(g.grantedBy)) names.push(g.grantedBy);
    return names;
}

/** A feat gives this form at this rank with no expiry (Change Shape: Animal Shape, Crawling Form): the spell's duration does not apply */
export function isIndefiniteFeatForm(character: Character, def: Pick<BattleFormDef, 'family' | 'variant'>, rank: number, grantedBy?: string): boolean {
    return featGrantsFor(character, def, rank, grantedBy).some(g => g.indefinite);
}
