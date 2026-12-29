/**
 * F6 L5. Condition penalties on the rolls of a monster in the GM table. Pure: the stat block keeps its printed numbers and a switch
 * ("apply the conditions of the combatant to the rolls") adds the penalty of the combatant's conditions to the bonus of each roll.
 * The stacking comes from `calculateConditionPenalties` (same type never adds up: Frightened 2 + Sickened 1 is -2, not -3).
 */
import { getConditions } from '../data/pf2e-loader';
import { getConditionNameIt } from '../data/translations';
import { FORMER_SKILL_NAMES_IT, skills } from '../data/skills';
import type { AbilityName } from '../types';
import type { RollLabelPart } from './rollLabel';
import {
    calculateConditionPenalties, getACPenalty, getAttackPenalty, getConditionSlug, getDamagePenalty, getPerceptionPenalty, getSavePenalty, getSkillPenalty,
    type ConditionPenalties,
} from './conditionModifiers';

export type MonsterRollKind = 'perception' | 'save' | 'fortitude' | 'reflex' | 'will' | 'skill' | 'attack' | 'ac' | 'damage' | 'spellDc' | 'spellAttack';

export interface MonsterRollInput {
    bonus: number;
    kind: MonsterRollKind;
    /** Key ability of a skill or an attack (Clumsy hits Dex, Enfeebled Str...). Unknown = only the penalties that hit every check. */
    ability?: AbilityName;
}

export interface MonsterRollBonus {
    /** Bonus to roll: the printed one plus the penalty. */
    bonus: number;
    /** The penalty added (0 or negative). */
    penalty: number;
    /** Ids of the conditions that really lower the roll (a condition hidden by a worse one of the same type is not listed). */
    applied: string[];
}

export interface ConditionRef { id: string; value?: number }

const SAVE_ABILITY = { fortitude: 'con', reflex: 'dex', will: 'wis' } as const;

function penaltyOf(input: MonsterRollInput, penalties: ConditionPenalties): number {
    switch (input.kind) {
        case 'perception': return getPerceptionPenalty(penalties);
        case 'ac': return getACPenalty(penalties);
        // Enfeebled: "Strength-based damage rolls". `ability` 'str' = the Strike adds Strength to damage
        case 'damage': return getDamagePenalty(penalties, input.ability === 'str');
        // Spellcasting of a creature (its key ability is not in the stat block): Stupefied hits "spellcasting attack rolls and DCs", Frightened and Sickened every check and DC
        case 'spellDc': return Math.min(penalties.all, penalties.intBased, penalties.wisBased, penalties.chaBased);
        case 'spellAttack': return Math.min(penalties.all, penalties.intBased, penalties.wisBased, penalties.chaBased, penalties.statusAttack) + penalties.attack + penalties.untypedAttack;
        case 'attack': return getAttackPenalty(penalties, input.ability);
        case 'fortitude': case 'reflex': case 'will': return getSavePenalty(SAVE_ABILITY[input.kind], penalties);
        case 'save': return Math.min(penalties.all, penalties.statusSave) + penalties.savingThrow + penalties.untypedSave;
        case 'skill':
            return input.ability
                ? getSkillPenalty(input.ability, penalties)
                : Math.min(penalties.all, penalties.statusSkill) + penalties.skill + penalties.untypedSkill;
    }
}

// The combatants store the slug ('prone'); the penalty calculator finds the rules of the data conditions (Prone, Blinded...) by Foundry `_id`
let idBySlug: Map<string, string> | null = null;
function loaderId(id: string): string {
    if (!idBySlug) idBySlug = new Map(getConditions().map(c => [getConditionSlug(c.id), c.id]));
    return idBySlug.get(id) ?? id;
}

const penaltyFor = (input: MonsterRollInput, conditions: readonly ConditionRef[]) =>
    penaltyOf(input, calculateConditionPenalties(conditions.map(c => ({ ...c, id: loaderId(c.id) }))));

/**
 * The bonus of a roll with the penalties of the combatant's conditions. `enabled` false (or no conditions) = the printed bonus, nothing applied.
 * `applied` lists, worst first, only the conditions that change the result: a Sickened 1 under a Frightened 2 is not there.
 */
export function monsterRollBonus(input: MonsterRollInput, conditions: readonly ConditionRef[] | undefined, enabled: boolean): MonsterRollBonus {
    const list = (conditions ?? []).filter(c => c && typeof c.id === 'string');
    if (!enabled || list.length === 0) return { bonus: input.bonus, penalty: 0, applied: [] };
    const penalty = Math.min(0, penaltyFor(input, list));
    if (penalty === 0) return { bonus: input.bonus, penalty: 0, applied: [] };
    // Worst first; a condition counts when adding it to the ones already counted lowers the total
    const solo = list.map(c => ({ c, penalty: penaltyFor(input, [c]) })).filter(entry => entry.penalty < 0).sort((a, b) => a.penalty - b.penalty);
    const counted: ConditionRef[] = [];
    let total = 0;
    for (const { c } of solo) {
        const next = penaltyFor(input, [...counted, c]);
        if (next < total) { counted.push(c); total = next; }
    }
    return { bonus: input.bonus + penalty, penalty, applied: counted.map(c => c.id) };
}

// Skill name (English id, English name or Italian name of the game data, lowercase, no accents) -> key ability
const fold = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
let skillAbilityByName: Map<string, AbilityName> | null = null;

/**
 * Key ability of a skill of a stat block ("Acrobatics", "Acrobazia", "Stealth", "Furtività", "Arcana Lore", "Sapienza Arcana").
 * Names come from the game data (`src/data/skills.ts`, English and Italian, also the Italian ones of older versions that a saved
 * creature may hold); a Lore is Intelligence. Unknown skills have none.
 */
export function monsterSkillAbility(name: string): AbilityName | undefined {
    if (!skillAbilityByName) {
        skillAbilityByName = new Map();
        for (const skill of skills) {
            if (skill.id === 'lore') continue;
            for (const label of [skill.id, skill.name, skill.nameIt]) skillAbilityByName.set(fold(label), skill.ability);
        }
        for (const [label, id] of Object.entries(FORMER_SKILL_NAMES_IT)) skillAbilityByName.set(fold(label), skills.find(s => s.id === id)!.ability);
    }
    const key = fold(name);
    if (/\blore$/.test(key) || /^(?:sapienza|conoscenza)\b/.test(key)) return 'int';
    return skillAbilityByName.get(key);
}

const RANGED_TRAIT = /^(ranged|range-increment|range|reload)\b/i;
const THROWN_TRAIT = /^thrown\b/i;
const hasTrait = (traits: string | undefined, pattern: RegExp) => (traits ?? '').split(',').some(trait => pattern.test(trait.trim()));

/** Key ability of a Strike's ATTACK roll: ranged and thrown ones use Dex, the others Str (Clumsy / Enfeebled). */
export function monsterAttackAbility(traits: string | undefined): AbilityName {
    return hasTrait(traits, RANGED_TRAIT) || hasTrait(traits, THROWN_TRAIT) ? 'dex' : 'str';
}

/** Key ability of a Strike's DAMAGE roll: melee and thrown Strikes add Strength to damage (Enfeebled); a ranged one (bow, gun) does not. */
export function monsterDamageAbility(traits: string | undefined): AbilityName {
    return hasTrait(traits, RANGED_TRAIT) && !hasTrait(traits, THROWN_TRAIT) ? 'dex' : 'str';
}

/**
 * A condition put on a combatant is already an active choice of the GM: its penalties apply to the rolls of that combatant at once.
 * The switch only lets the GM IGNORE them; the choice is kept per monster + combatant (changing turn or monster does not lose it).
 * A stat block opened without a combatant has no conditions, so nothing is applied or ignored.
 */
export type IgnoredConditionScopes = Readonly<Record<string, true>>;
export const conditionSwitchScope = (monsterId: string, combatantId?: string) => `${monsterId}|${combatantId ?? ''}`;
export const isConditionSwitchOn = (ignored: IgnoredConditionScopes, monsterId: string, combatantId?: string): boolean =>
    !ignored[conditionSwitchScope(monsterId, combatantId)];
/** New record with the conditions of that combatant ignored (`ignore` true) or applied again (false). */
export function setConditionsIgnored(ignored: IgnoredConditionScopes, monsterId: string, combatantId: string | undefined, ignore: boolean): IgnoredConditionScopes {
    const scope = conditionSwitchScope(monsterId, combatantId);
    const next: Record<string, true> = { ...ignored };
    if (ignore) next[scope] = true;
    else delete next[scope];
    return next;
}

const IGNORED_STORAGE_KEY = 'pf2e-gm-ignored-conditions';
/** Choices of the GM kept for the browser session (sessionStorage); empty when storage is missing or unreadable. */
export function readIgnoredConditionScopes(): IgnoredConditionScopes {
    try {
        const raw = JSON.parse(sessionStorage.getItem(IGNORED_STORAGE_KEY) ?? '{}');
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
        const out: Record<string, true> = {};
        for (const [scope, value] of Object.entries(raw)) if (value === true) out[scope] = true;
        return out;
    } catch { return {}; }
}
export function writeIgnoredConditionScopes(ignored: IgnoredConditionScopes): void {
    try { sessionStorage.setItem(IGNORED_STORAGE_KEY, JSON.stringify(ignored)); } catch { /* storage unavailable: the choice lives only in the page */ }
}

const bySlug = new Map<string, string>();
function englishName(slug: string): string {
    if (!bySlug.size) for (const condition of getConditions()) bySlug.set(getConditionSlug(condition.id), condition.name);
    return bySlug.get(slug) ?? slug;
}

/** "Frightened 2" / "Spaventato 2" as a bilingual label part. */
export function conditionLabelPart(condition: ConditionRef): RollLabelPart {
    const slug = getConditionSlug(condition.id);
    const en = englishName(slug);
    const it = getConditionNameIt(slug) ?? en;
    const suffix = condition.value !== undefined ? ` ${condition.value}` : '';
    return { en: `${en}${suffix}`, it: `${it}${suffix}` };
}

/**
 * Parts to append to the label of a roll made with the conditions applied, so the session log says why the bonus is not the printed one:
 * " (Frightened 2: -2)". Empty when nothing was applied.
 */
export function conditionRollNote(result: MonsterRollBonus, conditions: readonly ConditionRef[] | undefined): RollLabelPart[] {
    if (result.applied.length === 0) return [];
    const parts: RollLabelPart[] = [{ s: ' (' }];
    result.applied.forEach((id, index) => {
        const condition = (conditions ?? []).find(c => c.id === id) ?? { id };
        if (index > 0) parts.push({ s: ', ' });
        parts.push(conditionLabelPart(condition));
    });
    parts.push({ s: `: ${result.penalty})` });
    return parts;
}

/**
 * F6 L5. The table rows (combatants) of a bestiary monster: the stat block on screen belongs to the monster, the conditions to a row.
 * A row belongs to the monster by `monsterId` (or by its own id, a quick combatant selected from the table).
 */
export function combatantsOfMonster<T extends { id: string; monsterId?: string }>(entries: readonly T[], monsterId: string): T[] {
    return monsterId ? entries.filter(entry => entry.monsterId === monsterId || entry.id === monsterId) : [];
}

/** The row whose conditions the stat block uses: the one the GM chose, else the latest added (the same one the page uses for «in initiative»). */
export function pickCombatant<T extends { id: string; monsterId?: string }>(entries: readonly T[], monsterId: string, chosenId?: string): T | undefined {
    const rows = combatantsOfMonster(entries, monsterId);
    return rows.find(row => row.id === chosenId) ?? rows[rows.length - 1];
}
