/**
 * Optional roll modifiers the player ticked for the next roll (situational effects panel).
 * Session-only on purpose: they are "for that roll", consumed by the roll that uses them.
 */

import { selectorMatches, modifierAppliesToRoll, type OptionalRollModifier } from './situationalEffects';
import type { Buff } from '../types/character';
import { localizeSourceName, getStoredLanguage } from './sourceNameLabel';
import { rollTwiceCancelled, rollTwiceCancelNote } from './rollTwice';
import { findTickAgain } from './tickIdentity';
import { fatalRuleDice } from './weaponCriticalDamage';
import { DAMAGE_TYPE_IT_MAP } from '../data/damageTypes';

/** Bonuses already in the rolled value (the character's buffs, the level as proficiency of an untrained weapon); typed optional bonuses don't stack with them */
export type ExistingBonuses = (Pick<Buff, 'bonus' | 'selector'> & { type: Buff['type'] | 'proficiency' } & Partial<Pick<Buff, 'condition'>>)[];

const STACKING_TYPES = ['circumstance', 'status', 'item', 'proficiency'];

/** The number a tick gives to a roll that asks with these selectors: its `bonusBySelector` entry when the roll matches one, else `bonus`. */
export function optionalBonusFor(m: OptionalRollModifier, bonusSelector: string | string[]): number {
    const rolls = Array.isArray(bonusSelector) ? bonusSelector : [bonusSelector];
    for (const [selector, value] of Object.entries(m.bonusBySelector ?? {})) {
        if (rolls.some(r => selectorMatches(selector, r))) return value;
    }
    return m.bonus;
}

/**
 * Net bonus of the armed modifiers under the typed stacking rules: of each bonus type only the highest applies,
 * counting the same-type bonuses already included in the roll; typed penalties use the worst value, untyped modifiers add up.
 */
export function stackOptionalBonus(used: OptionalRollModifier[], bonusSelector: string | string[], allExisting: ExistingBonuses = []): number {
    // Conditional buffs are never in the rolled value (they are the optional modifiers themselves): they must not cancel their own tick
    const replacement = used.find(m => m.replacementAttackBonuses)?.replacementAttackBonuses
        ?? used.find(m => m.replacementSkillBonuses)?.replacementSkillBonuses;
    const existing = (replacement ?? allExisting).filter(b => !b.condition);
    let total = 0;
    const bestByType = new Map<string, number>();
    const worstByType = new Map<string, number>();
    // Two distinct increases to Pursue a Lead modify one circumstance bonus before stacking.
    let leadIncrease = 0;
    for (const m of used) {
        let bonus = optionalBonusFor(m, bonusSelector);
        if (m.leadBonus) {
            leadIncrease += bonus - m.leadBonus;
            bonus = m.leadBonus + leadIncrease;
        }
        if (bonus > 0 && STACKING_TYPES.includes(m.bonusType)) bestByType.set(m.bonusType, Math.max(bestByType.get(m.bonusType) ?? 0, bonus));
        else if (bonus < 0 && STACKING_TYPES.includes(m.bonusType)) worstByType.set(m.bonusType, Math.min(worstByType.get(m.bonusType) ?? 0, bonus));
        else total += bonus;
    }
    for (const [type, worst] of worstByType) {
        const already = Math.min(0, ...existing.filter(b => b.type === type && b.bonus < 0 && (Array.isArray(bonusSelector) ? bonusSelector : [bonusSelector]).some(s => selectorMatches(b.selector, s))).map(b => b.bonus));
        total += Math.min(0, worst - already);
    }
    for (const [type, best] of bestByType) {
        const reflex = type === 'item' && used.find(m => m.reflexReplacement)?.reflexReplacement;
        if (reflex) {
            total += Math.max(best, reflex.keepItem) - reflex.remove;
            continue;
        }
        const already = Math.max(0, ...existing.filter(b => b.type === type && b.bonus > 0 && (Array.isArray(bonusSelector) ? bonusSelector : [bonusSelector]).some(s => selectorMatches(b.selector, s))).map(b => b.bonus));
        total += Math.max(0, best - already);
    }
    return total;
}

let armed: OptionalRollModifier[] = [];
const listeners = new Set<() => void>();
const consumeListeners = new Set<(used: OptionalRollModifier[]) => void>();
/** Called with the modifiers a roll just consumed (e.g. the sheet marks the Spellstrike as spent). */
export function subscribeConsumedModifiers(listener: (used: OptionalRollModifier[]) => void): () => void {
    consumeListeners.add(listener);
    return () => { consumeListeners.delete(listener); };
}
const emit = () => listeners.forEach(l => l());

/**
 * Per-weapon scoping: a weapon's optional modifiers get the id `weapon:<key>|<id>`, so a tick belongs to that weapon only.
 * A roll with a `scope` uses the armed modifiers of that scope plus the unscoped ones; a roll without scope ignores scoped ones.
 */
export const scopedModifierId = (scope: string, id: string): string => `weapon:${scope}|${id}`;
const isScopedId = (id: string): boolean => id.startsWith('weapon:');

/** Armed modifiers a roll may use: its own scope's, plus the unscoped ones (minus those the scoped tick already covers). */
export function getArmedForScope(scope?: string): OptionalRollModifier[] {
    if (!scope) return armed.filter(m => !isScopedId(m.id));
    const prefix = scopedModifierId(scope, '');
    const own = armed.filter(m => m.id.startsWith(prefix));
    // The base id is what follows the known scope prefix: a scope may itself contain '|' (Courageous Anthem window keys)
    const ownBase = new Set(own.map(m => m.id.slice(prefix.length)));
    return [...own, ...armed.filter(m => !isScopedId(m.id) && !ownBase.has(m.id))];
}

/** The damage type an armed tick of this Strike sets for its damage (Dazing Blow: bludgeoning); undefined when none is armed. Read BEFORE the roll consumes the ticks. */
export function armedDamageType(scope?: string): string | undefined {
    return getArmedForScope(scope).find(m => m.setsDamageType)?.setsDamageType;
}

const DIE_SIZES = ['d4', 'd6', 'd8', 'd10', 'd12'];

/**
 * The damage with the die an armed tick changes (Dual-Handed Assault: one step up, or the weapon's two-hand die): only the FIRST dice term, the weapon's own die; the runes' dice
 * and the flat part stay. A step stops at d12; a change that is not a die of the list leaves the damage as it is. Read BEFORE the roll consumes the tick (`armedDieChange`).
 */
export function applyDieChange(damage: string, change: { step?: 1; size?: string } | undefined): string {
    if (!change) return damage;
    return damage.replace(/^(\d+)(d\d+)/, (whole, n: string, die: string) => {
        if (change.size && DIE_SIZES.includes(change.size)) return `${n}${change.size}`;
        const i = DIE_SIZES.indexOf(die);
        return change.step && i >= 0 ? `${n}${DIE_SIZES[Math.min(DIE_SIZES.length - 1, i + change.step)]}` : whole;
    });
}

/**
 * The Strike's damage formula and its typed extra dice without the dice an armed tick takes the place of (Conductive Weapon's 1d12 instead of the shock 1d6). Nothing
 * changes when those dice are not among the Strike's extras. Read BEFORE the roll consumes the tick.
 */
export function withoutReplacedDice(
    damage: string,
    extra: Array<{ damageType: string; dice: string }> | undefined,
    scope?: string,
    groupTypes?: Array<string | undefined>,
): { damage: string; extra: Array<{ damageType: string; dice: string }> | undefined; groupTypes: Array<string | undefined> | undefined } {
    const replaced = getArmedForScope(scope).find(m => m.replacesDice)?.replacesDice;
    const at = replaced ? (extra ?? []).findIndex(e => e.dice === replaced.dice && e.damageType === replaced.damageType) : -1;
    if (!replaced || at < 0) return { damage, extra, groupTypes };
    // The term of the formula with those dice AND that type, so that the colours of the other dice stay in their place; the last one with those dice if no type is known
    const terms = [...damage.matchAll(/\d+d\d+/g)];
    const same = terms.map((m, i) => i).filter(i => terms[i][0] === replaced.dice && damage[terms[i].index - 1] === '+');
    const term = same.find(i => groupTypes?.[i] === replaced.damageType) ?? same[same.length - 1];
    return {
        damage: term === undefined ? damage : `${damage.slice(0, terms[term].index - 1)}${damage.slice(terms[term].index + replaced.dice.length)}`,
        extra: extra!.filter((_, i) => i !== at),
        groupTypes: term === undefined ? groupTypes : groupTypes?.filter((_, i) => i !== term),
    };
}

/** The die change of an armed tick of this Strike (Dual-Handed Assault), undefined when none is armed */
export function armedDieChange(scope?: string): { step?: 1; size?: string } | undefined {
    return getArmedForScope(scope).find(m => m.dieChange)?.dieChange;
}

export function subscribeArmedModifiers(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function getArmedModifiers(): OptionalRollModifier[] {
    return armed;
}

/** Shared ticks (`sharedAcross`) already used by some of their rolls in the current cast: modifier id -> the branches rolled. */
const sharedBranchesUsed = new Map<string, Set<string>>();

function markDamagePending(m: OptionalRollModifier): void {
    if (m.singleStrike) sharedBranchesUsed.set(m.id, new Set(['attack']));
}

/** A branch that is an attack roll (`attack`, `ranged-attack`, `spell-attack`…): it opens a Strike, it never follows one */
const isAttackBranch = (branch: string): boolean => branch === 'attack' || branch.endsWith('-attack');

/** The branch of a shared modifier a roll with these selectors belongs to (undefined for an ordinary modifier). */
const sharedBranchOf = (m: OptionalRollModifier, rollSelectors: string[]): string | undefined =>
    m.sharedAcross?.find(branch => rollSelectors.some(s => selectorMatches(branch, s)));

/** Has this shared tick already given its bonus to the branch (healing, damage) a roll with these selectors belongs to? */
const sharedAlreadyUsedHere = (m: OptionalRollModifier, rollSelectors: string[]): boolean => {
    const branch = sharedBranchOf(m, rollSelectors);
    return branch !== undefined && !!sharedBranchesUsed.get(m.id)?.has(branch);
};

// Toggling a shared tick off and on again mid-cast keeps the rolls it already served (the cast ends in `finishCastModifiers`), EXCEPT a weapon's shared tick
// (`weapon:` scope: Deadly Aim): switching it on again is the player opening a new Strike with it, so it starts over (nothing served yet)
export function setArmedModifier(mod: OptionalRollModifier, on: boolean, scope?: string): void {
    // A tick that does not exist (an effect that gives no tick, e.g. one applied by the roll on its own) is never armed: it would break every roll that reads the store
    if (!mod || typeof mod.id !== 'string') return;
    if (on && isScopedId(mod.id) && mod.sharedAcross && !armed.some(m => m.id === mod.id)) {
        sharedBranchesUsed.delete(mod.id);
        // A window-only bonus selected after the d20 still belongs to that Strike.
        if (reservedForWindow(mod) && strikeAttackWasRolled(weaponWindowScope)) markDamagePending(mod);
    }
    // A tick listing `exclusiveWith` switches those ticks off when armed (they are alternatives, never both)
    // Ticks of the same `exclusiveGroup` are alternatives too (the hunter's edge precision die: shared by several rangers, or the ranger's own)
    armed = on
        ? [...armed.filter(m => m.id !== mod.id && !(mod.exclusiveWith ?? []).includes(m.id) && !(mod.exclusiveGroup !== undefined && m.exclusiveGroup === mod.exclusiveGroup)), mod]
        : armed.filter(m => m.id !== mod.id);
    // With a physical d20, withdrawing the declaration also withdraws the dependent miss tick of this weapon.
    if (!on && mod.outcomeNotes && !strikeAttackWasRolled(scope)) {
        const dependent = getArmedForScope(scope).filter(m => m.requiresAttackNote && mod.outcomeNotes?.some(n => n.source === m.source));
        armed = armed.filter(m => !dependent.includes(m));
    }
    emit();
}

/** Ticks an attack roll armed by itself in this dice window (Backswing under Follow-Up Assault): armed once, so the player can switch them off */
const autoArmedIds = new Set<string>();
export const wasAutoArmed = (id: string): boolean => autoArmedIds.has(id);
export const markAutoArmed = (id: string): void => { autoArmedIds.add(id); };
/** A new dice window opens (a weapon, a spell) or the current one closes: the next attack roll may arm its ticks by itself again */
export const resetAutoArmed = (): void => { autoArmedIds.clear(); };

// Keep a selection made on the weapon card until that weapon's window actually opens.
let weaponWindowScope: string | undefined;

/** The open weapon window owns this tick until the Strike ends or the window closes. */
export function reservedForWindow(m: OptionalRollModifier): boolean {
    return m.singleStrike === 'window' && !!weaponWindowScope && m.id.startsWith(scopedModifierId(weaponWindowScope, ''));
}

export function expireTurnStrikeTicks(at: 'end' | 'start' = 'end'): void {
    for (const m of armed) {
        if (at === 'start' ? m.untilTurnStart : m.singleStrike && m.expiresAtTurnEnd) {
            sharedBranchesUsed.delete(m.id);
            setArmedModifier(m, false);
        }
    }
}

/**
 * A weapon's dice window opens: the registry of automatic arming starts over, and the ticks of THIS weapon that are still armed but are not in
 * the list the window shows (`shown`: its optionalModifiers) are disarmed. A tick armed and never consumed (Forceful armed during a Follow-Up
 * Assault whose Strike missed, window closed without the damage roll) would otherwise stay armed out of sight and be applied, with its label, to
 * the next Strike of the same weapon that no longer offers it. Other scopes and the unscoped ticks are untouched.
 * A tick that stays armed is replaced by the one the window shows (same id): the armed object is a snapshot, and what a roll reads from it (the dice
 * of Vicious Swing, a bonus, a MAP penalty, a type) depends on the grip, the runes or the stance the weapon has NOW. Armed at two hands, the window
 * opened at one hand must roll the one-hand dice, not the old ones. The object is taken whole, never compared field by field.
 */
export function beginWeaponWindow(scope: string | undefined, shown: OptionalRollModifier[]): void {
    weaponWindowScope = scope;
    resetAutoArmed();
    // A shared tick of this weapon that served only one roll of its Strike in a window that closed (Deadly Aim: attack rolled, damage never) is spent
    spendStartedSharedTicks(scope);
    // A next-attack declaration follows the chosen element to the first eligible weapon.
    for (const tick of armed) {
        if (tick.singleStrike !== 'next-eligible') continue;
        const next = shown.find(m => m.singleStrike === tick.singleStrike && m.exclusiveGroup === tick.exclusiveGroup && m.diceType === tick.diceType);
        if (next && next.id !== tick.id) setArmedModifier(next, true);
    }
    syncWeaponScope(scope, shown);
}

/**
 * A new attack roll of a weapon opens a NEW Strike: the shared ticks of this weapon's scope that served only one of their rolls in the previous Strike
 * (Deadly Aim: the attack missed so no damage was rolled, or only the damage was rolled) belong to that Strike and are spent now, so they never carry
 * their −2 or their bonus over to the next one. A shared tick not started yet stays armed for this Strike.
 */
export function beginStrike(scope: string | undefined): void {
    // The previous Strike of this weapon ends here (its on-miss ticks are spent, if its attack was rolled in the app)
    endStrike(scope);
    spendStartedSharedTicks(scope);
}

/**
 * A Strike (attack + damage) ends when: the Damage is pressed (either button), a new attack roll of the same weapon opens the next one, or the window's
 * rolls are emptied (it closes, or another row opens: `endAllStrikes`). Then the on-miss ticks (`halfOnMiss` / `fullOnMiss`: Certain Stratagem,
 * Confident / Precise Finisher) of that weapon that were ARMED WHEN THE STRIKE'S ATTACK WAS ROLLED in the app are spent (their ids are remembered by
 * `markStrikeAttackRolled`). A tick armed AFTER that attack belongs to the next Strike and survives (Strike 1 missed, no Damage, Finisher armed for Strike 2),
 * and one armed with no attack rolled stays (the Damage then reads it as «I missed»).
 */
const strikesWithAttack = new Map<string, Set<string>>();

/** The attack roll of a Strike of this weapon was rolled in the app (called right after `beginStrike`, which ended the previous Strike): remembers the on-miss ticks armed now */
export function markStrikeAttackRolled(scope: string | undefined): void {
    if (!scope) return;
    const ticks = getArmedForScope(scope);
    strikesWithAttack.set(scope, new Set(ticks.filter(m => m.halfOnMiss || m.fullOnMiss).map(m => m.id)));
    // No modifier on the d20. Only the damage branch remains available until this Strike ends.
    ticks.forEach(markDamagePending);
}

export const strikeAttackWasRolled = (scope: string | undefined): boolean => !!scope && strikesWithAttack.has(scope);

/** The Strike of this weapon ends: spend the on-miss ticks that were armed at its attack roll (when it was rolled in the app) */
export function endStrike(scope: string | undefined): void {
    if (!scope) return;
    const ids = strikesWithAttack.get(scope);
    if (!ids) return;
    strikesWithAttack.delete(scope);
    if (!armed.some(m => ids.has(m.id))) return;
    // Silent for the consume listeners: no roll used these ticks, and closing the window spends no effect (useSpentEffects)
    armed = armed.filter(m => !ids.has(m.id));
    emit();
}

/** The window's rolls are emptied (it closes, or another row opens): every Strike in progress ends */
export function endAllStrikes(): void {
    for (const m of armed) {
        if (!reservedForWindow(m) && !(m.singleStrike && sharedBranchesUsed.has(m.id))) continue;
        sharedBranchesUsed.delete(m.id);
        setArmedModifier(m, false);
    }
    weaponWindowScope = undefined;
    for (const scope of [...strikesWithAttack.keys()]) endStrike(scope);
}

/**
 * The shared ticks of this weapon's scope that already served some of their rolls: the attack roll that opens the next Strike spends them (`beginStrike`),
 * so they give nothing to it. ONE function for the two readers of "what enters the next attack roll": the attack roll (which calls `beginStrike` first)
 * and the title of the Attack buttons (which must show the same number without spending anything).
 */
export function startedSharedTickIds(scope: string | undefined): Set<string> {
    if (!scope || sharedBranchesUsed.size === 0) return new Set();
    const prefix = scopedModifierId(scope, '');
    return new Set([...sharedBranchesUsed.keys()].filter(id => id.startsWith(prefix)));
}

/** `accept` for an attack roll that opens a new Strike: the ticks this roll would spend first (`startedSharedTickIds`) are not offered to it. */
export function acceptForNewStrike(scope: string | undefined, accept?: (m: OptionalRollModifier) => boolean): (m: OptionalRollModifier) => boolean {
    const started = startedSharedTickIds(scope);
    return m => !started.has(m.id) && (!accept || accept(m));
}

function spendStartedSharedTicks(scope: string | undefined): void {
    const spent = startedSharedTickIds(scope);
    if (spent.size === 0) return;
    for (const id of spent) sharedBranchesUsed.delete(id);
    armed = armed.filter(m => !spent.has(m.id));
    emit();
}

/**
 * The armed ticks of this weapon's scope are kept against the list the window shows NOW and nothing else (a tick the list lacks is disarmed, one it has
 * is taken from it whole). Used when the window opens (beginWeaponWindow) and when the weapon's Strike changes under it: a melee weapon that can be thrown
 * has two lists (melee, thrown), and a tick of the one the window no longer shows must not apply unseen.
 */
export function syncWeaponScope(scope: string | undefined, shown: OptionalRollModifier[]): void {
    if (!scope) return;
    const prefix = scopedModifierId(scope, '');
    let changed = false;
    const next: OptionalRollModifier[] = [];
    for (const m of armed) {
        if (!m.id.startsWith(prefix)) { next.push(m); continue; }
        // by shape, not by id alone: the id carries the rule's position, and a neighbour may have taken the old number (tickIdentity.ts)
        const fresh = findTickAgain(m, shown);
        if (fresh !== m) changed = true;
        if (fresh && !next.some(x => x.id === fresh.id)) next.push(fresh);
    }
    if (!changed) return;
    armed = next;
    emit();
}

/**
 * Brings the armed ticks up to date with a character that changed (armedTickSync.ts): `resolve` gives each tick back as it is (kept), another
 * object (the one the sheet offers now: its checkbox shows it, its number is today's) or null (switched off). Silent for the consume listeners:
 * no roll used a tick that is switched off.
 */
export function refreshArmedModifiers(resolve: (tick: OptionalRollModifier) => OptionalRollModifier | null): void {
    let changed = false;
    const next: OptionalRollModifier[] = [];
    for (const tick of armed) {
        const fresh = resolve(tick);
        if (fresh !== tick) changed = true;
        if (!fresh || next.some(m => m.id === fresh.id)) continue;
        // a shared tick half used keeps what it already served under its new id
        const served = fresh.id !== tick.id ? sharedBranchesUsed.get(tick.id) : undefined;
        if (served) { sharedBranchesUsed.delete(tick.id); sharedBranchesUsed.set(fresh.id, served); }
        next.push(fresh);
    }
    for (const tick of armed) if (!next.some(m => m.id === tick.id)) sharedBranchesUsed.delete(tick.id);
    if (!changed) return;
    armed = next;
    emit();
}

export function clearArmedModifiers(): void {
    weaponWindowScope = undefined;
    sharedBranchesUsed.clear();
    strikesWithAttack.clear();
    autoArmedIds.clear();
    if (armed.length === 0) return;
    armed = [];
    emit();
}

/**
 * End of a cast (the dice window closes or another opens): a shared tick that already served some of its rolls but not all
 * (Sorcerous Potency on Heal: only one of the two rolls was made) is spent, and so is a tick whose bonus depends on the cast
 * (`castBound`: Potency's bonus is the spell's rank) even if it was never used: neither carries over to the next cast.
 */
export function finishCastModifiers(): void {
    // The window closes (or a new cast opens): the ticks an attack roll armed by itself may be armed again by the next window
    resetAutoArmed();
    endAllStrikes();
    const spent = new Set(sharedBranchesUsed.keys());
    sharedBranchesUsed.clear();
    const next = armed.filter(m => !spent.has(m.id) && !m.castBound);
    if (next.length === armed.length) return;
    armed = next;
    emit();
}

/**
 * Add the armed modifiers that match the roll's bonus selector to its modifier, and consume them.
 * Returns the new modifier and a label suffix like " (+2 Eyes of the Cat)".
 */
export function applyArmedModifiers(bonusSelector: string | string[], modifier: number, existing: ExistingBonuses = [], scope?: string, accept?: (m: OptionalRollModifier) => boolean, consume = true, wouldArm: OptionalRollModifier[] = [], fatalDie?: number): { modifier: number; labelSuffix: string; used: OptionalRollModifier[] } {
    const rollSelectors = Array.isArray(bonusSelector) ? bonusSelector : [bonusSelector];
    // A shared tick gives its bonus once per branch (healing, damage) of the cast
    // `wouldArm`: only for a preview (consume = false): ticks the roll arms by itself (Backswing under Follow-Up Assault), counted without arming them
    const armedNow = getArmedForScope(scope);
    let used = [...armedNow, ...wouldArm.filter(m => !armedNow.some(a => a.id === m.id))].filter(m => (!accept || accept(m)) && modifierAppliesToRoll(m, rollSelectors) && !sharedAlreadyUsedHere(m, rollSelectors));
    if (used.length === 0) return { modifier, labelSuffix: '', used };
    if (consume) consumeArmed(used, rollSelectors);
    if (fatalDie) used = fatalRuleDice(used, fatalDie);
    const bonus = stackOptionalBonus(used, bonusSelector, existing);
    const language = getStoredLanguage();
    // `nameIt`: the Italian text of a name that is also an internal key (Brutal Finish «(two hands, …)»), shown instead of the English name.
    // A tick named as its source reads the source's Italian name, as its checkbox does (Backswing → «Colpo di ritorno»)
    const baseLabel = (m: OptionalRollModifier) => {
        if (language !== 'it') return localizeSourceName(m.name, language);
        return m.nameIt || (m.sourceIt && m.name === m.source ? m.sourceIt : localizeSourceName(m.name, language));
    };
    // A flat spell-damage bonus of its own type (Oath of the Slayer: +3 SPIRIT on a vitality spell) says its type in the label: the roll's formula keeps it in
    // the total (the dice parser stops at the first type word), so the label is where the player and the GM read what kind of damage it is
    const typeLabel = (type: string) => (language === 'it' ? (DAMAGE_TYPE_IT_MAP[type] ?? type) : type);
    // Extra dice of a named type whose own name does not say it (Bespell Strikes: «+1d6 force Bespell Strikes»): the type goes before the name, never in a nested
    // parenthesis (the roll log reads «(…)» as a damage-type icon and a bracket inside the suffix came out empty)
    const label = (m: OptionalRollModifier) => (m.damageType && !m.dice && m.selectors.some(s => /damage$/.test(s)) && !m.damageType.includes('{')
        ? `${typeLabel(m.damageType)} ${baseLabel(m)}`
        : m.dice && m.diceType && m.selectors.some(s => /damage$/.test(s)) && !m.diceType.includes('{') && /^[a-z]+$/.test(m.diceType) && m.source && m.name === m.source
            ? `${typeLabel(m.diceType)} ${baseLabel(m)}`
            : baseLabel(m));
    return {
        modifier: modifier + bonus,
        used,
        // A save's degree rule keeps its note in the label too (the outcome needs a typed DC: without one the note is the information)
        labelSuffix: ` (${used.map(m => m.mapPenalty !== undefined ? `${language === 'it' ? 'PAM' : 'MAP'} -${m.mapPenalty} ${label(m)}` : m.degreeNote ? `${label(m)}: ${language === 'it' && m.degreeNoteIt ? m.degreeNoteIt : m.degreeNote}` : m.dice ? `+${m.dice}${m.bonus ? ` ${m.bonus > 0 ? '+' : ''}${m.bonus}` : ''} ${label(m)}` : optionalBonusFor(m, rollSelectors) === 0 && !m.damageType ? label(m) : `${optionalBonusFor(m, rollSelectors) >= 0 ? '+' : ''}${optionalBonusFor(m, rollSelectors)} ${label(m)}`).join(', ')}${rollTwiceCancelled(used) ? `; ${rollTwiceCancelNote(language)}` : ''})`,
    };
}

/** Spend the modifiers a roll used: a shared tick only once all its branches have been rolled; notifies the listeners. */
function consumeArmed(used: OptionalRollModifier[], rollSelectors: string[]): void {
    const spent = used.filter(m => {
        const branch = sharedBranchOf(m, rollSelectors);
        if (branch === undefined) return true;
        const done = sharedBranchesUsed.get(m.id) ?? new Set<string>();
        done.add(branch);
        // A weapon's shared tick whose only rolls left are attack rolls (Deadly Aim: the damage was rolled first) can give nothing more: the attack roll that
        // opens the next Strike spends it anyway (`beginStrike`), so it is spent now and the checkbox does not stay on for a roll that would not use it
        const remaining = (m.sharedAcross ?? []).filter(b => !done.has(b));
        if (remaining.length === 0 || (isScopedId(m.id) && remaining.every(isAttackBranch))) { sharedBranchesUsed.delete(m.id); return true; }
        sharedBranchesUsed.set(m.id, done);
        return false;
    });
    armed = armed.filter(m => !spent.includes(m));
    emit();
    consumeListeners.forEach(l => l(used));
}

/** Keep a coupled spell outside the weapon's minimum, fatal die substitution and critical extras. */
export function armedStrikeDamage(selector: string, formula: string, existing: ExistingBonuses, scope: string | undefined,
    factor: 1 | 2 | 3, accept: (m: OptionalRollModifier) => boolean, consume: boolean, ownType: string, wouldArm: OptionalRollModifier[] = [], fatalDie?: number) {
    const weapon = applyArmedToFormula(selector, formula, existing, scope, factor > 1, m => !m.spellDamage && accept(m), consume, ownType, wouldArm, fatalDie);
    const spells = applyArmedModifiers(selector, 0, [], scope, m => !!m.spellDamage && accept(m), consume, wouldArm);
    const spellDamage = spells.used.flatMap(m => (m.spellDamage ?? []).map(part =>
        m.undoubled ? { ...part, factor: 1, nonAttack: true } : { ...part, factor }));
    return { ...weapon, spellDamage, labelSuffix: weapon.labelSuffix + spells.labelSuffix };
}

/** Sum of the armed modifiers for a selector, without consuming them (AC is displayed, not rolled). */
export function sumArmedModifiers(bonusSelector: string | string[], existing: ExistingBonuses = []): number {
    return stackOptionalBonus(armed.filter(m => modifierAppliesToRoll(m, Array.isArray(bonusSelector) ? bonusSelector : [bonusSelector])), bonusSelector, existing);
}

/**
 * Damage roll: append the armed matching modifiers to the formula ("1d8+3" -> "1d8+3+2") and consume them.
 * Done before a critical doubling, so flat bonuses double like the rest of the damage.
 * Foundry `critical` modifiers follow the hit: `critical: true` ones are used only when `critical` is set and are returned
 * apart (`criticalExtra`, "+1d6+2") to be added AFTER the doubling; `critical: false` ones are skipped on a critical hit.
 * Skipped modifiers stay armed.
 */
export function applyArmedToFormula(bonusSelector: string, formula: string, existing: ExistingBonuses = [], scope?: string, critical = false, extraAccept?: (m: OptionalRollModifier) => boolean, consume = true, ownType?: string, wouldArm: OptionalRollModifier[] = [], fatalDie?: number) {
    // `ownType` (the damage type of the spell or of the Strike being rolled): a flat damage bonus of ANOTHER type (Oath of the Slayer: +3 spirit on a vitality spell; Smithing
    // Weapons: +1 fire on a Strike) is not part of the formula nor of the total: weaknesses, resistances and immunities work per type, so it comes back apart in `typedExtras`
    // Only the plain flat ticks that apply on every hit: one «only on a critical hit» (`critical`), «never doubled» (`undoubled`) or that only counts when the Strike fails keeps its own branch below
    const isTyped = (m: OptionalRollModifier) => !!ownType && !!m.damageType && !m.dice && !m.persistent && !m.persistentDice && m.critical === undefined && !m.undoubled && !m.halfOnMiss && !m.fullOnMiss
        && m.selectors.some(s => selectorMatches(s, bonusSelector)) && !m.damageType.includes('{') && m.damageType !== ownType;
    // Keep the type beside each die actually appended, after selector filtering and fatal substitution.
    const typedDice: Array<{ dice: string; damageType: string }> = [];
    const criticalTypedDice: typeof typedDice = [];
    const part = (accept0: (m: OptionalRollModifier) => boolean, afterMultiplier = false) => {
        const accept = (m: OptionalRollModifier) => accept0(m) && (!extraAccept || extraAccept(m));
        const res = applyArmedModifiers(bonusSelector, 0, existing, scope, accept, consume, wouldArm, critical ? fatalDie : undefined);
        if (!res.labelSuffix) return { suffix: '', labelSuffix: '' };
        const dice = res.used.filter(m => m.dice && m.selectors.some(s => selectorMatches(s, bonusSelector))).map(m => {
            if (!consume && ownType && m.dice && m.diceType && /^[a-z]+$/.test(m.diceType) && m.diceType !== ownType) {
                (afterMultiplier ? criticalTypedDice : typedDice).push({ dice: m.dice, damageType: m.diceType });
            }
            return `+${m.dice}`;
        }).join('');
        return { suffix: `${dice}${res.modifier === 0 ? '' : `${res.modifier > 0 ? '+' : '-'}${Math.abs(res.modifier)}`}`, labelSuffix: res.labelSuffix };
    };
    // A tick that only counts when the Strike fails (half or whole: Certain Stratagem, Confident / Precise Finisher) is a roll of its own, never part of the formula
    const onMissOnly = (m: OptionalRollModifier) => !!m.halfOnMiss || !!m.fullOnMiss;
    const regular = part(m => !onMissOnly(m) && !isTyped(m) && !m.undoubled && (m.critical === undefined || (m.critical === false && !critical)));
    const onCrit = critical ? part(m => !onMissOnly(m) && !isTyped(m) && !m.undoubled && m.critical === true, true) : { suffix: '', labelSuffix: '' };
    // Undoubled dice (Spellstrike save spell): never doubled by a critical hit, so they go after the doubling
    const plain = part(m => !!m.undoubled && !isTyped(m) && !onMissOnly(m) && (m.critical === undefined || m.critical === critical), critical);
    // The typed bonuses: one value per damage type (taken and spent here, like the rest), named in the label
    const typedExtras: TypedExtra[] = [];
    let typedLabel = '';
    if (ownType) {
        const types = [...new Set([...getArmedForScope(scope), ...wouldArm].filter(m => isTyped(m) && (!extraAccept || extraAccept(m))).map(m => m.damageType as string))];
        for (const damageType of types) {
            const res = applyArmedModifiers(bonusSelector, 0, existing, scope, m => isTyped(m) && m.damageType === damageType && (!extraAccept || extraAccept(m)), consume, wouldArm);
            if (res.modifier !== 0) typedExtras.push({ damageType, value: res.modifier });
            typedLabel += res.labelSuffix;
        }
    }
    return {
        formula: `${formula}${regular.suffix}${critical ? '' : plain.suffix}`,
        labelSuffix: regular.labelSuffix + onCrit.labelSuffix + plain.labelSuffix + typedLabel,
        criticalExtra: onCrit.suffix + (critical ? plain.suffix : ''),
        ...(typedDice.length ? { typedDice } : {}),
        ...(criticalTypedDice.length ? { criticalTypedDice } : {}),
        typedExtras,
    };
}

/** A flat damage bonus of a type of its own, kept apart from the total of the roll (see `applyArmedToFormula`) */
export interface TypedExtra { damageType: string; value: number }

/**
 * Preview of `applyArmedToFormula` (same logic, `sharedAcross` and `extraAccept` included) that does NOT consume the armed
 * modifiers nor notify listeners: for button titles, which are redrawn while the roll is the one that spends the ticks.
 */
export function previewArmedToFormula(bonusSelector: string, formula: string, existing: ExistingBonuses = [], scope?: string, critical = false, extraAccept?: (m: OptionalRollModifier) => boolean, ownType?: string, wouldArm: OptionalRollModifier[] = []): { formula: string; labelSuffix: string; criticalExtra: string; typedExtras: TypedExtra[] } {
    return applyArmedToFormula(bonusSelector, formula, existing, scope, critical, extraAccept, false, ownType, wouldArm);
}

type AttackNotes = readonly { source?: string }[];

/** Before an in-app attack the armed attack tick declares the use of Int. Once rolled, only that attack's notes count. */
function declaredAttack(scope: string | undefined, source: string) {
    return getArmedForScope(scope).find(m => m.outcomeNotes?.some(n => n.source === source));
}

export function meetsAttackNote(m: OptionalRollModifier, scope?: string, notes?: AttackNotes): boolean {
    if (!m.requiresAttackNote) return true;
    return strikeAttackWasRolled(scope) ? !!notes?.some(n => n.source === m.source) : !!declaredAttack(scope, m.source);
}

function missModifiers(bonusSelector: string, scope?: string, criticalFailure = false, notes?: AttackNotes) {
    const matching = getArmedForScope(scope).filter(m => (m.halfOnMiss || m.fullOnMiss) && m.dice && m.selectors.some(s => selectorMatches(s, bonusSelector)));
    // Effects restricted to a failure are spent on critical failure but give no dice.
    const lost = matching.filter(m => (criticalFailure && m.onFailureOnly)
        || !meetsAttackNote(m, scope, notes));
    return { matching, lost, found: matching.find(m => !lost.includes(m)) };
}

function failureDiceModifier(bonusSelector: string, scope?: string) {
    return getArmedForScope(scope).find(m => m.failureDice && m.dice && m.selectors.some(s => selectorMatches(s, bonusSelector)));
}

/** Same priority as the Damage button, without spending any ticks. */
export function previewMissDamageModifier(bonusSelector: string, scope: string | undefined, degree: number | null, notes?: AttackNotes) {
    return (degree === 1 ? failureDiceModifier(bonusSelector, scope) : undefined)
        ?? missModifiers(bonusSelector, scope, degree === 0, notes).found;
}

/**
 * A ticked "miss" modifier (Certain Stratagem) for a damage roll: consumed and returned. The roll is then just its
 * dice, halved, instead of the weapon damage.
 */
export function takeHalfOnMissModifier(bonusSelector: string, scope?: string, spendAll = false, criticalFailure = false, notes?: AttackNotes): OptionalRollModifier | undefined {
    const { matching, lost, found } = missModifiers(bonusSelector, scope, criticalFailure, notes);
    // `spendAll`: the Strike is resolved (a known hit) and every on-miss tick armed for it is spent, not only the first (Certain Stratagem + Precise Finisher)
    const taken = spendAll ? matching : found ? [...lost, found] : lost;
    if (taken.length === 0) return undefined;
    if (found?.requiresAttackNote && !strikeAttackWasRolled(scope)) {
        const declaration = declaredAttack(scope, found.source);
        if (declaration) taken.push(declaration);
    }
    armed = armed.filter(m => !taken.includes(m));
    emit();
    consumeListeners.forEach(l => l(taken));
    return found;
}

/**
 * Brutal Finish on a Strike KNOWN to have failed: its armed tick (`failureDice`) is taken and returned; the damage roll is then just its dice (the failure
 * effect: one weapon damage die), no weapon damage and no other tick. Undefined when no such tick is armed for the scope.
 */
export function takeFailureDiceModifier(bonusSelector: string, scope?: string): OptionalRollModifier | undefined {
    const found = failureDiceModifier(bonusSelector, scope);
    if (!found) return undefined;
    armed = armed.filter(m => m !== found);
    emit();
    consumeListeners.forEach(l => l([found]));
    return found;
}

/** Keep only the optional modifiers that apply to at least one of the given roll selectors. */
export function filterOptionalModifiers(mods: OptionalRollModifier[], bonusSelectors: string[]): OptionalRollModifier[] {
    return mods.filter(m => modifierAppliesToRoll(m, bonusSelectors));
}
