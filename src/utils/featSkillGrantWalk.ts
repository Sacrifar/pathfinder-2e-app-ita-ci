/**
 * Walks the curated skill grant of a feat/heritage (data/featSkillGrants.ts).
 *
 * One code path serves both sides: with no picks it lists the choices the player must make (`slots`, used by the
 * feat browser), with picks it produces the rank changes to apply (`ops`, used by the recalculation). Because the
 * same walk decides which "already trained" extra picks exist, the stored choices line up with the slots.
 */

import { skills } from '../data/skills';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatSkillGrantByName, type ExtraPick, type FeatSkillGrant, type GrantRank } from '../data/featSkillGrants';
import type { Character, CharacterFeat, SkillProficiency } from '../types';
import { normalizeLoreName, ADDITIONAL_LORE_FEAT_IDS } from './ancestryBackgroundEffects';
import { hasFixedRankLore } from './fixedRankLores';
import { fixedGrantedLore, isPresetGrantedLore } from './grantedLore';
import { loreKey, loresFromElsewhere } from './loreSources';
import { getArchetypeWaySkill } from './gunslingerArchetype';
import { WITCH_PATRONS } from './witchPatron';
import { getDedicationEidolonSkills } from './summonerDedication';
import { getDeityById } from '../data/deities';
import { getFeatById } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoiceParsing';
import { getDedicationDruidOrder } from './druidOrderSystem';
import { getOracleMysteryFeatures } from './archetypeChoiceOptions';
import { getMysteryById, getMysterySkills, loreWithSubject } from './oracleMystery';
import { getDedicationBloodlineSkills } from './bloodlineSkills';

/**
 * A later, independently chosen Additional Lore keeps its subject and progression. The earlier feat cannot
 * see it at its own level. On a tie the fixed grant already sees Additional Lore, so do not offer two picks.
 */
export function replacesEarlierLore(owner: Character, entry: CharacterFeat, before: (feat: CharacterFeat) => SkillProficiency[]): boolean {
    const subject = entry.choices?.[0];
    if (!subject || entry.grantedBy || entry.level <= 1) return false;
    const key = loreKey(subject);
    return getEffectiveFeats(owner).some(f => {
        if (f.level >= entry.level) return false;
        const feat = getFeatById(f.featId);
        const grant = getFeatSkillGrantByName(feat?.name);
        if (!feat || !grant) return false;
        if (grant.steps.some(s => !s.granted && s.already?.pick.kind === 'lore' && s.skill?.toLowerCase() === key)) return true;
        if (!grant.picksByStep || !f.choices?.some(value => value && loreKey(value) === key)) return false;
        // Replay the earlier grant at its level. A stored replacement whose step has closed gives no Lore.
        const atLevel = { ...owner, level: f.level };
        const picks = f.choices.slice(parseFeatChoices(feat).length);
        const ctx = buildWalkContext(atLevel, before(f), picks, feat.rawId || feat.id);
        return walkSkillGrant(grant, ctx).ops.some(op => op.skill.toLowerCase() === key);
    });
}

export interface GrantPickSlot {
    /** Storage position among the grant's picks (0-based, including reserved positions). */
    index: number;
    kind: 'skill' | 'lore';
    /** Listed options; undefined = any skill (kind 'skill') or a free-text Lore (kind 'lore') */
    options?: string[];
    /** Recorded for the eidolon, never applied to the character (Dual Studies) */
    eidolon?: boolean;
    /** Takes the place of something already trained («another Lore skill of your choice») */
    another?: boolean;
}

export interface GrantOp {
    skill: string;
    /** Rank reached (0..4); the consumer never lowers an existing rank */
    rank: number;
}

export interface WalkContext {
    level: number;
    /** Current rank of a skill / Lore (0 untrained .. 4 legendary) */
    rankOf: (name: string) => number;
    /** Skills and Lores the character is trained in */
    trainedSkills: () => string[];
    /** Stored values of the grant's picks, in slot order */
    picks?: string[];
    /** Resolves '@name' skills (Gunslinger way) */
    resolveDynamic?: (name: string) => string | undefined;
    /** Divine skills of the character's deity, for '@deitySkill' (two: the player picks one) */
    deitySkills?: string[];
    /** Rank for «already trained» checks: ignores a Lore only this very feat gives (its Additional Lore copy) */
    baselineRankOf?: (name: string) => number;
    /** A Lore whose rank only its own feat sets (fixedRankLores): no pick raises it, so no menu lists it */
    isFixedRank?: (name: string) => boolean;
}

export interface WalkResult {
    slots: GrantPickSlot[];
    ops: GrantOp[];
    /** Ranks a step gives at a level above the context's one («expert at 7th level») */
    later?: Array<GrantOp & { level: number }>;
}

const AFTER_RANK = { expert: 2, master: 3, legendary: 4 } as const;

/** Display name of a skill or Lore from a stored value ('acrobatics', 'Acrobatics', 'warfare', 'Warfare Lore') */
export function canonicalSkillName(value: string, kind: 'skill' | 'lore' = 'skill'): string {
    const v = value.trim();
    const lower = v.toLowerCase();
    if (kind === 'skill' || /\blore$/i.test(v)) {
        const def = skills.find(s => s.id !== 'lore' && (s.id === lower || s.name.toLowerCase() === lower));
        if (def) return def.name;
    }
    if (kind === 'lore' || /\blore$/i.test(v)) return normalizeLoreName(v);
    return v.charAt(0).toUpperCase() + v.slice(1);
}

function rankValue(rank: GrantRank, current: number): number {
    if (rank === 'untrained') return 0;
    if (rank === 'trained') return 1;
    if (rank === 'expert') return 2;
    if (rank === 'expertOrMaster') return current >= 2 ? 3 : 2;
    if (rank === 'master') return 3;
    if (rank === 'raise') return Math.min(current + 1, 3);
    return current >= 1 ? 2 : 1; // upgrade: trained, or expert if already trained
}

export function walkSkillGrant(grant: FeatSkillGrant, ctx: WalkContext): WalkResult {
    const slots: GrantPickSlot[] = [];
    const ops: GrantOp[] = [];
    const later: WalkResult['later'] = [];
    const overrides = new Map<string, number>();
    const key = (n: string) => n.toLowerCase();
    const rank = (n: string) => overrides.get(key(n)) ?? ctx.rankOf(n);
    const before = (n: string) => (ctx.baselineRankOf ?? ctx.rankOf)(n);
    let slotIndex = 0;

    const apply = (name: string, target: number) => {
        ops.push({ skill: name, rank: target });
        overrides.set(key(name), Math.max(rank(name), target));
    };
    const afterRank = (skill: string, after: Array<[number, keyof typeof AFTER_RANK]> | undefined): number => {
        let best = 0;
        for (const [lvl, r] of after ?? []) {
            if (ctx.level >= lvl) best = Math.max(best, AFTER_RANK[r]);
            else later.push({ skill, level: lvl, rank: AFTER_RANK[r] });
        }
        return best;
    };
    const takePick = (kind: 'skill' | 'lore', options: string[] | undefined, eidolon?: boolean, another?: boolean): string | undefined => {
        // Counted outside `ctx.picks?.[…]`: without picks (the plan) the optional chain would not advance it, and every menu was `grantPick_0`
        const index = slotIndex++;
        slots.push({ index, kind, ...(options ? { options } : {}), ...(eidolon ? { eidolon } : {}), ...(another ? { another } : {}) });
        const raw = ctx.picks?.[index]?.trim();
        if (raw === 'Lore' && options?.includes('Lore')) return undefined;
        return raw ? canonicalSkillName(raw, kind) : undefined;
    };
    const own = grant.excludeGranted
        ? grant.steps.map(s => (s.skill?.startsWith('@') ? ctx.resolveDynamic?.(s.skill) : s.skill))
        : [];
    // A replacement must leave a viable choice for the feat's own skill menu,
    // even if the player answers the replacement first.
    if (grant.picksByStep) for (const { whenAll } of grant.steps) {
        const remaining = whenAll?.skills.filter(name => before(name) < whenAll.atLeast);
        if (remaining?.length === 1) own.push(remaining[0]);
    }
    const extraOptions = (e: ExtraPick): string[] | undefined => {
        const listed = e.options === 'trained' ? ctx.trainedSkills() : e.options?.map(o => canonicalSkillName(o));
        // A free skill pick ("another skill of your choice") lists every skill; either way a skill the pick would not raise
        // (already at the rank it gives: trained for 'trained', expert for 'expert') is not offered
        const all = listed ?? (e.kind === 'skill' ? skills.filter(s => s.id !== 'lore').map(s => s.name) : undefined);
        const options = all?.filter(o => rankValue(e.rank, rank(o)) > rank(o) && !own.includes(o) && !ctx.isFixedRank?.(o));
        return options && !listed && e.rank === 'trained' ? [...options, 'Lore'] : options;
    };
    const takeExtra = (e: ExtraPick, after?: Array<[number, keyof typeof AFTER_RANK]>) => {
        // Every extra pick is there because something is already trained
        const v = takePick(e.kind, extraOptions(e), undefined, true);
        // A saved replacement now excluded by the menu must not open another replacement.
        // Two fixed steps granting the same skill (e.g. Turvu) still count separately.
        if (v && !own.includes(v)) apply(v, Math.max(rankValue(e.rank, rank(v)), afterRank(v, after)));
    };

    let nextStep = 0;
    for (const step of grant.steps) {
        if (grant.picksByStep) {
            slotIndex = nextStep;
            nextStep += step.pick?.count ?? 1;
        }
        if (step.skill === '@quahSkill') {
            const { skill, options } = quahTraining(ctx);
            if (options) slots.push({ index: slotIndex++, kind: 'skill', options, another: true });
            if (skill) apply(skill, 1);
            continue;
        }
        if (step.whenAll && step.extra) {
            // "Already trained in all of these": judged before the feat's own upgrades
            if (step.whenAll.skills.every(s => before(canonicalSkillName(s)) >= step.whenAll!.atLeast)) takeExtra(step.extra);
            continue;
        }
        if (step.whenAny && step.extra) {
            if (step.whenAny.skills.some(s => before(canonicalSkillName(s)) >= step.whenAny!.atLeast)) takeExtra(step.extra);
            continue;
        }

        // Two divine skills (Shelyn, «select Crafting or Performance»): one of them, or the free pick if either is already trained
        const deitySkills = step.skill === '@deitySkill' ? ctx.deitySkills ?? [] : [];
        if (deitySkills.length > 1 && step.already) {
            // (before the feat: a deity skill taken as the replacement for Religion does not count)
            if (deitySkills.some(o => before(o) >= step.already!.atLeast)) takeExtra(step.already.pick);
            else {
                const value = takePick('skill', deitySkills);
                if (value && deitySkills.includes(value)) apply(value, 1);
            }
            continue;
        }

        if (step.skill) {
            const name = step.skill.startsWith('@') ? ctx.resolveDynamic?.(step.skill) : canonicalSkillName(step.skill);
            if (!name) continue;
            const current = step.granted && ctx.baselineRankOf ? ctx.baselineRankOf(name) : rank(name);
            if (step.already && current >= step.already.atLeast) takeExtra(step.already.pick);
            const r = step.rank ?? 'trained';
            apply(name, Math.max(rankValue(r, current), afterRank(name, step.after)));
            continue;
        }

        if (step.pick) {
            const pick = step.pick;
            const listed = pick.options?.map(o => canonicalSkillName(o, pick.kind));
            // The listed skills the step would still raise, judged before its picks: a slot beyond their number goes to the fallback
            // (the plan walks without picks, so the earlier slots cannot tell the later ones)
            const stillToRaise = pick.untrainedFirst && listed ? listed.filter(o => rankValue(step.rank ?? 'trained', rank(o)) > rank(o)) : [];
            for (let i = 0; i < (pick.count ?? 1); i++) {
                let options = listed;
                let kind = pick.kind;
                let stepRank: GrantRank = step.rank ?? 'trained';
                let ranks = pick.optionRanks;
                let another = false;
                if (pick.untrainedFirst && listed) {
                    // (untrained for 'trained', below expert for 'expert'), minus the ones the earlier picks have raised
                    if (i < stillToRaise.length) options = stillToRaise.filter(o => rankValue(stepRank, rank(o)) > rank(o));
                    else if (pick.ifAllTrained) {
                        options = extraOptions(pick.ifAllTrained);
                        kind = pick.ifAllTrained.kind;
                        stepRank = pick.ifAllTrained.rank;
                        ranks = undefined;
                        another = true;
                    }
                }
                const optionRank = (name: string) => (ranks && Object.entries(ranks).find(([o]) => canonicalSkillName(o, pick.kind).toLowerCase() === name.toLowerCase())?.[1]) || stepRank;
                // Like the extra picks, the menu offers only what the pick would still raise, now or at the level of its `after`
                // ranks. The eidolon's skill is not judged on the character; a free-text Lore has no menu
                if (kind === 'skill') options ??= skills.filter(s => s.id !== 'lore').map(s => s.name);
                if (!pick.eidolon && !pick.offerRaised) {
                    options = options?.filter(o => Math.max(rankValue(optionRank(o), rank(o)), ...(step.after ?? []).map(([, r]) => AFTER_RANK[r])) > rank(o));
                }
                const value = takePick(kind, options, pick.eidolon, another);
                if (!value || pick.eidolon) continue;
                apply(value, Math.max(rankValue(optionRank(value), rank(value)), afterRank(value, step.after)));
            }
        }
    }
    return { slots, ops, ...(later.length > 0 ? { later } : {}) };
}

const WITCH_DEDICATION_IDS = ['y0vdu6DGhKKElmE6', 'witch-dedication'];

/** Skill of the tradition of the patron picked in Witch Dedication (Arcana / Nature / Occultism / Religion), if a patron was picked. */
export function getWitchDedicationPatronSkill(character: Character): string | undefined {
    const cf = getEffectiveFeats(character).find(f => WITCH_DEDICATION_IDS.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
    const picked = cf?.choiceMap ? Object.values(cf.choiceMap) : cf?.choices ?? [];
    for (const v of picked) {
        const key = String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const patron = Object.values(WITCH_PATRONS).find(p => p.id === key || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === key);
        if (patron) return { arcane: 'Arcana', divine: 'Religion', occult: 'Occultism', primal: 'Nature' }[patron.tradition];
    }
    return undefined;
}

const RANKS: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

/** The mystery saved on an Oracle Dedication entry (the value is the class feature's _id or slug). */
export function getDedicationMystery(entry: Pick<CharacterFeat, 'choices' | 'choiceMap'> | undefined): string | undefined {
    // The plan's prefixed key is not missed: migrateFeatPlanChoices (featChoiceMigration.ts) copies it into `choices[0]`
    const value = entry?.choiceMap?.mystery || entry?.choices?.[0];
    return value ? getOracleMysteryFeatures().find(o => o.id === value || o.slug === value)?.slug : undefined;
}

export function oracleDedicationEntry(character: Character): CharacterFeat | undefined {
    return getEffectiveFeats(character).find(f => (f.featId === 'oracle-dedication' || f.featId === 'OUNj8nXTHwGcEdlh') && (f.level ?? 1) <= (character.level || 1));
}

/** Skill of the mystery picked in Oracle Dedication. */
function getDedicationMysterySkill(character: Character): string | undefined {
    return getMysterySkills(getDedicationMystery(oracleDedicationEntry(character)))[0];
}

/** The Lore named for the mystery that trains one of choice (Lore mystery). */
function getDedicationMysteryLore(character: Character): string | undefined {
    const entry = oracleDedicationEntry(character);
    return getMysteryById(getDedicationMystery(entry))?.loreOfChoice ? loreWithSubject(normalizeLoreName(entry?.choiceMap?.mysteryLore ?? '')) : undefined;
}

export const QUAH_SKILLS = [
    ['Lyrune-Quah', 'religion'], ['Shadde-Quah', 'athletics'], ['Shriikirri-Quah', 'nature'],
    ['Shundar-Quah', 'diplomacy'], ['Sklar-Quah', 'intimidation'], ['Skoan-Quah', 'medicine'], ['Tamiir-Quah', 'acrobatics'],
] as const;

/** Only the skill actually trained carries Assurance. A bare Lore still needs a subject. */
export function quahTraining(ctx: WalkContext): { skill?: string; options?: string[] } {
    const quah = ctx.resolveDynamic?.('@quahSkill');
    if (!quah) return {};
    if (!ctx.rankOf(quah)) return { skill: quah };
    const options = skills.filter(s => s.id !== 'lore' && !ctx.rankOf(s.name)).map(s => s.name);
    const raw = ctx.picks?.[0];
    const picked = typeof raw === 'string' ? canonicalSkillName(raw) : '';
    const lore = /\sLore$/.test(picked) && !ctx.rankOf(picked);
    return { skill: lore || options.includes(picked) ? picked : undefined, options: [...options, 'Lore'] };
}

export function quahSkill(entry: CharacterFeat): string {
    const skill = entry.choiceMap?.quahSkill;
    return typeof skill === 'string' && QUAH_SKILLS.some(([, id]) => id === skill) ? skill : '';
}

/** The skill behind a '@…' step: it comes from a pick made on the feat itself, so it needs the character that holds the feat. */
function dynamicSkill(name: string, owner: Character, deitySkills: string[]): string | undefined {
    if (name === '@quahSkill') {
        const bond = getEffectiveFeats(owner).find(f => getFeatById(f.featId)?.id === 'quah-bond');
        const skill = bond && quahSkill(bond);
        return skill ? canonicalSkillName(skill) : undefined;
    }
    if (name === '@gunslingerWay') return getArchetypeWaySkill(owner);
    if (name === '@witchPatronSkill') return getWitchDedicationPatronSkill(owner);
    if (name.startsWith('@eidolonSkill')) return getDedicationEidolonSkills(owner)[Number(name.slice('@eidolonSkill'.length))];
    if (name === '@deitySkill') return deitySkills.length === 1 ? deitySkills[0] : undefined;
    // Already a Lore name: «Stealth» typed as a Lore must not train the skill
    if (name === '@mysteryLore') return getDedicationMysteryLore(owner);
    const id = name === '@druidOrderSkill' ? getDedicationDruidOrder(owner)?.orderSkill
        : name === '@mysterySkill' ? getDedicationMysterySkill(owner)
            : name.startsWith('@bloodlineSkill') ? getDedicationBloodlineSkills(owner)[Number(name.slice('@bloodlineSkill'.length))]
                : undefined;
    return id ? canonicalSkillName(id) : undefined;
}

/** The skill picked in the feat's own choice (Bright Lion: Deception or Diplomacy), for '@ownSkill' steps. */
function getOwnSkillChoice(owner: Character, featId: string | undefined): string | undefined {
    let def: ReturnType<typeof getFeatById>;
    const entry = getEffectiveFeats(owner).find(f => {
        def = (f.level ?? 1) <= (owner.level || 1) ? getFeatById(f.featId) : undefined;
        return !!def && (def.rawId || def.id) === featId;
    });
    // Only what the feat's own «skill» menu offers, from the places its ChoiceSets are saved in: a grant pick (a Lore typed
    // as «Stealth») is saved after them and under a `grantPick_N` alias
    const menus = (entry && def?.rules?.filter(r => r.key === 'ChoiceSet')) || [];
    const offered = menus.find(r => r.flag === 'skill')?.choices;
    const allowed = Array.isArray(offered) ? offered.map(c => canonicalSkillName(String((c as { value?: unknown }).value ?? ''))) : [];
    const saved = Object.entries(entry?.choiceMap ?? {}).filter(([key]) => !/(^|_)grantPick_/.test(key)).map(([, v]) => v);
    return [...saved, ...(entry?.choices ?? []).slice(0, menus.length)]
        .map(v => canonicalSkillName(String(v ?? '')))
        .find(v => allowed.includes(v));
}

/** The source gives a choice of subject alongside its own training picks.
 * Fixed copies confer their progression even when a replacement is due. */
export function isGrantLoreChoice(entry: CharacterFeat): boolean {
    return !!entry.grantedBy && ADDITIONAL_LORE_FEAT_IDS.includes(entry.featId)
        && !!getFeatSkillGrantByName(getFeatById(entry.grantedBy)?.name)?.picksByStep
        && !isPresetGrantedLore(entry.grantedBy, entry.choices?.[0]);
}

/** The free Additional Lore copies a feat gave (a copy stores the slug, the caller may hold the Foundry _id) */
export function additionalLoreCopiesOf(feats: CharacterFeat[], featId: string | undefined): CharacterFeat[] {
    const granting = featId ? getFeatById(featId) : undefined;
    if (!granting) return [];
    const ids = [granting.id, granting.rawId];
    // (a feat without _id must not match the entries without grantedBy)
    return feats.filter(f => !!f.grantedBy && ids.includes(f.grantedBy) && ADDITIONAL_LORE_FEAT_IDS.includes(f.featId));
}

/**
 * Context over a skill list: ranks, trained skills, the Gunslinger way skill, and (for steps flagged `granted`)
 * the Lores that bonus Additional Lore feats granted by `grantingFeatId` add, which do not count as "already trained".
 * `owner` is the character holding the feat: sheet and level plan judge the ranks on a build WITHOUT it (and its copies).
 */
export function buildWalkContext(
    character: Character,
    skillList: SkillProficiency[],
    picks?: string[],
    grantingFeatId?: string,
    owner: Character = character
): WalkContext {
    // A junction writes its Lore as «Lore: X», the same skill as «X Lore»
    const skillKey = (name: string) => (/\blore\b/i.test(name) ? loreKey(name) : name.toLowerCase());
    const rankOf = (name: string) => {
        const key = skillKey(name);
        return Math.max(0, ...skillList.filter(s => skillKey(s.name) === key).map(s => RANKS.indexOf(s.proficiency)));
    };
    // The Lores of the feat's free Additional Lore copies are not «already trained» for its own steps, unless something else
    // trains them too
    const ownLores = new Set<string>();
    const copies = additionalLoreCopiesOf(getEffectiveFeats(character), grantingFeatId);
    const given = copies.flatMap(f => {
        const lore = f.choices?.[0] || fixedGrantedLore(f.grantedBy);
        return lore ? [loreKey(lore)] : [];
    });
    if (given.length > 0) {
        const others = loresFromElsewhere(character, new Set(copies));
        for (const lore of given) if (!others.has(lore)) ownLores.add(lore);
    }
    const deitySkills = (character.deityId ? getDeityById(character.deityId)?.skills ?? [] : []).map(s => canonicalSkillName(s.id));
    return {
        level: character.level,
        rankOf,
        trainedSkills: () => skillList.filter(s => s.proficiency !== 'untrained').map(s => s.name),
        picks,
        deitySkills,
        resolveDynamic: name => (name === '@ownSkill' ? getOwnSkillChoice(owner, grantingFeatId) : dynamicSkill(name, owner, deitySkills)),
        baselineRankOf: name => (ownLores.has(skillKey(name)) ? 0 : rankOf(name)),
        isFixedRank: name => hasFixedRankLore(owner, name),
    };
}
