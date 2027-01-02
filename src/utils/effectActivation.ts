/**
 * Switching a library effect on or off (`Character.activeEffects`).
 *
 * Temporary Hit Points (`TempHP` rule) are a consumable state, not a modifier: they are set ONCE, when the effect is
 * switched on, into the sheet's own temporary HP (`hitPoints.temporary`, the field of the HP dialog), and never again by
 * the recalculation (otherwise they would regenerate after damage). Core rule (and Foundry's TempHP rule element,
 * `onCreate`): temporary HP don't stack, the higher value wins, so activation only ever raises the current value.
 * The sheet notes which effect raised them: what is left of them goes when that effect ends, however it ends
 * (tempHpFromEffect.ts, read by the recalculation). The effect's `onTurnStart` refresh is a per-turn event the sheet runs
 * only for received ally auras that ask for it (`renewAllyTempHp` in allyEffects.ts, called from `applyTurnStartEffects`).
 */

import type { ActiveEffect, Character } from '../types';
import { getEffectById } from '../data/effectLibrary';
import { getConditions } from '../data/pf2e-loader';
import { clearOtherStances, stanceEffects } from './stanceState';
import { canEnterLibraryStance } from './stanceRequirements';
import { isPhysicalMutagenActive, takeMutagenDamage } from './alchemistPhysicalMutagens';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules } from './activeRules';
import { getConditionSlug } from './conditionModifiers';
import { LIBRARY_EXTRA_RULE_KEYS } from './effectInstances';
import { conditionSlugOfUuid, isLastingConditionGrant } from './reminderConditions';
import { claimTempHp, reconcileEffectTempHp } from './tempHpFromEffect';
import { hasArmoredCourage, hasToughCookie } from './guardianSimpleFeats';
import { getAlteredWornArmor } from './armorAlterations';

/** Recheck on activation too: equipment or HP can change while the picker is open. */
export function guardianEffectRequirement(character: Character, name: string) {
    if (name === 'Armored Courage') {
        const category = getAlteredWornArmor(character)?.category;
        return { note: 'effects.armoredCourage', met: hasArmoredCourage(character) && (category === 'medium' || category === 'heavy') };
    }
    if (name === 'Tough Cookie') {
        const { current, max } = character.hitPoints;
        return { note: 'effects.toughCookie', met: hasToughCookie(character) && max > 0 && current * 2 <= max };
    }
}

/** Temporary HP the effect grants right now (0 when it grants none or its formula/predicate gives nothing); `character` must already list the effect */
export function effectTempHp(character: Character, effect: ActiveEffect): number {
    let best = 0;
    const facts = buildSheetFacts(character);
    for (const { rule, source, selections } of getActiveRules(character, ['TempHP'])) {
        if (source.kind !== 'effect' || source.id !== effect.id) continue;
        const events = rule.events as { onCreate?: boolean } | undefined;
        if (events && events.onCreate === false) continue;
        if (evaluateSheetPredicate(rule.predicate, facts) === 'fail') continue;
        const value = evaluateRuleNumber(rule.value, character, selections);
        if (value !== undefined && value > best) best = Math.trunc(value);
    }
    return best;
}

/**
 * The Hit Points the drink takes (`LoseHitPoints`: Quicksilver Mutagen, «damage equal to twice your level»), paid once like the temporary ones.
 * None when the same mutagen is already on from the Alchemist modal, which has taken them (`setPhysicalMutagen`); Perfect Mutagen suppresses the rule.
 */
function effectHpLoss(character: Character, effect: ActiveEffect): number {
    const name = getEffectById(effect.effectId)?.name ?? '';
    if (name.startsWith('Quicksilver Mutagen') && isPhysicalMutagenActive(character, 'quicksilver')) return 0;
    let loss = 0;
    for (const { rule, source, selections } of getActiveRules(character, ['LoseHitPoints'])) {
        if (source.kind === 'effect' && source.id === effect.id) loss += Math.trunc(evaluateRuleNumber(rule.value, character, selections) ?? 0);
    }
    return loss;
}

/**
 * The stored toggles without those the effect brings with it (One with the Spirits: spirit damage): switched on again, it starts with them off, as the
 * choice belonged to the time before. Only for the entries whose toggleable options the sheet keeps (`LIBRARY_EXTRA_RULE_KEYS`): the same option of another source is left alone.
 */
function withoutOwnToggles(character: Character, effect: ActiveEffect): Character {
    const def = getEffectById(effect.effectId);
    const stored = character.activeToggles;
    if (!def || !stored?.length || !LIBRARY_EXTRA_RULE_KEYS[def.name]?.has('RollOption')) return character;
    const own = new Set(def.rules.filter(r => r.key === 'RollOption' && r.toggleable === true).map(r => String(r.option)));
    return stored.some(t => own.has(t)) ? { ...character, activeToggles: stored.filter(t => !own.has(t)) } : character;
}

/**
 * The conditions the effect leaves on the sheet (`isLastingConditionGrant`), stored like one set by hand and never below the value already there
 * (Player Core, «Damage and Conditions»: a drained creature stays drained after the affliction ends)
 */
function withLastingConditions(character: Character, effect: ActiveEffect): Character {
    const before = character.conditions ?? [];
    let conditions = before;
    for (const { rule, source } of getActiveRules(character, ['GrantItem'])) {
        if (source.kind !== 'effect' || source.id !== effect.id || !isLastingConditionGrant(rule)) continue;
        const slug = conditionSlugOfUuid(String(rule.uuid));
        const def = getConditions().find(c => c.name.toLowerCase().replace(/\s+/g, '-') === slug);
        if (!def) continue;
        const badge = (Array.isArray(rule.alterations) ? rule.alterations : []).find((a: unknown) => (a as { property?: string })?.property === 'badge-value') as { value?: unknown } | undefined;
        const value = typeof badge?.value === 'number' ? badge.value : 1;
        const own = conditions.find(c => getConditionSlug(c.id) === slug);
        if (!own) conditions = [...conditions, { id: def.id, value }];
        else if ((own.value ?? 1) < value) conditions = conditions.map(c => (c === own ? { ...c, value } : c));
    }
    return conditions === before ? character : { ...character, conditions };
}

/**
 * The character with the effect switched on (its temporary HP set when higher than the current ones, its lasting conditions stored). A stage of an
 * affliction replaces the card of the other stages (`EffectDef.affliction`): you are subjected to the effects of the new stage only
 */
export function activateEffect(input: Character, effect: ActiveEffect): Character {
    const { affliction, stanceSlug, name } = getEffectById(effect.effectId) ?? {};
    const requirement = name && guardianEffectRequirement(input, name);
    if (requirement && (!requirement.met || input.activeEffects?.some(e => e.effectId === effect.effectId))) return input;
    if (stanceSlug && !canEnterLibraryStance(input, stanceSlug)) return input;
    const current = stanceSlug ? clearOtherStances(input, stanceSlug) : input;
    const others = (current.activeEffects ?? []).filter(e => !(stanceSlug && e.effectId === effect.effectId)
        && (!affliction || getEffectById(e.effectId)?.affliction !== affliction));
    // A card this one replaces has just left the list (by the caller, or here for a stage): its temporary HP go before the new amount is compared
    const character = reconcileEffectTempHp({ ...current, activeEffects: others });
    const switchedOn: Character = { ...withoutOwnToggles(character, effect), activeEffects: [...others, effect] };
    const conditioned = withLastingConditions(switchedOn, effect);
    if (name === 'Armored Courage') {
        conditioned.conditions = (conditioned.conditions ?? []).flatMap(c => {
            if (getConditionSlug(c.id) !== 'frightened') return [c];
            return (c.value ?? 1) > 1 ? [{ ...c, value: (c.value ?? 1) - 1 }] : [];
        });
    }
    const next = takeMutagenDamage(conditioned, effectHpLoss(conditioned, effect));
    return grantCardHp(next, effect);
}

export { canEnterLibraryStance } from './stanceRequirements';

/** A stance ends as soon as its equipment requirements cease to hold. */
export function reconcileLibraryStanceRequirements(c: Character): Character {
    if (!c.activeEffects?.length) return c;
    const activeEffects = c.activeEffects.filter(e => canEnterLibraryStance(c, getEffectById(e.effectId)?.stanceSlug));
    return activeEffects.length === c.activeEffects.length ? c : { ...c, activeEffects };
}

export function renewCenotaphHp(c: Character): Character {
    const effect = stanceEffects(c).find(e => getEffectById(e.effectId)?.stanceSlug === 'cenotaph-stance');
    return effect && canEnterLibraryStance(c, 'cenotaph-stance') ? grantCardHp(c, effect) : c;
}

function grantCardHp(next: Character, effect: ActiveEffect): Character {
    const tempHp = effectTempHp(next, effect);
    const until = getEffectById(effect.effectId)?.stanceSlug === 'cenotaph-stance' ? 'turn-start' : undefined;
    const pool = next.hitPoints?.temporary ?? 0;
    if (tempHp > pool) return claimTempHp({ ...next, hitPoints: { ...next.hitPoints, temporary: tempHp } }, effect, until);
    // The same amount from a second card of the same effect: the newer one lasts longer
    return tempHp > 0 && tempHp === pool && next.tempHpFromEffect?.effectId === effect.effectId ? claimTempHp(next, effect, until) : next;
}

/**
 * `after` without the effects that lasted as long as one that just left (`EffectDef.partOf`: the Invocations and the spirit trance). An effect whose
 * parent was never on stays: the player switched it on by hand. Received ones follow their offer. Same array when nothing is dropped.
 */
export function dropOrphanedParts(before: readonly ActiveEffect[], after: ActiveEffect[]): ActiveEffect[] {
    const own = (effects: readonly ActiveEffect[]) => new Set(effects.filter(e => !e.fromAlly).map(e => getEffectById(e.effectId)?.name));
    const left = own(after);
    const gone = [...own(before)].filter(name => !left.has(name));
    if (gone.length === 0) return after;
    const next = after.filter(e => e.fromAlly || !gone.includes(getEffectById(e.effectId)?.partOf));
    return next.length === after.length ? after : next;
}

/** The character without the effect and what lasted as long as it (its temporary HP go at the recalculation) */
export function deactivateEffect(character: Character, effectInstanceId: string): Character {
    const effects = character.activeEffects ?? [];
    return { ...character, activeEffects: dropOrphanedParts(effects, effects.filter(e => e.id !== effectInstanceId)) };
}
