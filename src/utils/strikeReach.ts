/**
 * Portata (reach) dei Colpi in mischia (lotto D8): l'etichetta accanto alla gittata dei Colpi a distanza.
 *
 * Regola (Player Core, «Size and Reach», pag. 421): la portata dipende dalla taglia, dalla forma (alta o lunga) e dal tratto reach dell'arma:
 *   taglia   | alta | lunga          Minuscola 0/0, Piccola 5/5, Media 5/5, Grande 10/5, Enorme 15/10, Mastodontica 20/15
 * Foundry (`SIZE_TO_REACH`, actor/creature/values.ts) usa la colonna «lunga» come predefinita: Minuscola 0, Piccola 5, Media 5, Grande 5, Enorme 10, Mastodontica 15;
 * una creatura alta la ottiene con la regola `CreatureSize` (`reach`: add / upgrade / override), che qui si legge. Jotun's Heart: «Your size becomes Huge. You have a
 * 10-foot reach» (override 10); la sua postura: «When you enter Jotun's Battle Stance... it now increases the reach of any weapon you are wielding, or your fist
 * unarmed attack, by 5 feet» (ActiveEffectLike `system.attributes.reach.base` +5, con l'interruttore `jotuns-heart-reach`).
 * Tratto reach (Player Core, tratti delle armi): «This weapon can be used to attack enemies up to 10 feet away instead of only adjacent enemies»: +5 ft alla portata
 * (Foundry: la portata dell'arma e' quella della creatura piu' 5).
 *
 * Il default di un personaggio Medio e' 5 ft (1,5 m); un'arma da tiro (con incremento di gittata) non ha portata: ha la gittata.
 */
import type { Character, CreatureSize } from '../types/character';
import { getActiveRules, buildSheetFacts, evaluateSheetPredicate, factsForRule, resolveSelectionRef } from './activeRules';
import { getCharacterSize } from './recalcMovementSenses';
import { hasStanceCard } from './stanceState';
import { fixedReachFt, isRangedWeapon } from './weaponIsRanged';
import { getEffectiveFeats } from './featSlotUsage';
import { compliantGoldExtraReach } from './exemplarSpark';
import { getFeatById } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';

/** Foundry `SIZE_TO_REACH`: the «long» column of the Size and Reach table (a tall creature gets its reach from a `CreatureSize` rule) */
export const SIZE_TO_REACH_FT: Record<CreatureSize, number> = { tiny: 0, small: 5, medium: 5, large: 5, huge: 10, gargantuan: 15 };

const numberOf = (raw: unknown): number | undefined => {
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
    return Number.isFinite(n) ? n : undefined;
};

/** Apply a Foundry modification mode (`add`, `upgrade`, `override`) to a number */
function applyMode(current: number, mode: unknown, value: number): number {
    if (mode === 'override') return value;
    if (mode === 'upgrade') return Math.max(current, value);
    if (mode === 'add') return current + value;
    return current;
}

/** The creature's natural reach in feet: its size, the `CreatureSize` rules that change it (Jotun's Heart: 10) and the reach-base rules that hold (the stance's +5 while its toggle is on) */
export function getCharacterReach(character: Character): number {
    // Size steps (Applereed Mutagen) change the space only, never the reach
    let reach = SIZE_TO_REACH_FT[getCharacterSize(character, { ignoreSizeSteps: true, beforeMantle: true })] ?? 5;
    const facts = buildSheetFacts(character);
    // A CreatureSize rule gives the reach of its size and, with `reach`, changes it (the size rules are read by getCharacterSize; here only their `reach`)
    for (const ar of getActiveRules(character, ['CreatureSize'])) {
        if (evaluateSheetPredicate(ar.rule.predicate, factsForRule(facts, ar)) !== 'pass') continue;
        const mods = ar.rule.reach;
        if (!mods || typeof mods !== 'object') continue;
        for (const [mode, raw] of Object.entries(mods as Record<string, unknown>)) {
            const value = numberOf(resolveSelectionRef(raw, ar.selections));
            if (value !== undefined) reach = applyMode(reach, mode, value);
        }
    }
    const stanceOn = isJotunBattleStanceOn(character, facts);
    for (const ar of getActiveRules(character, ['ActiveEffectLike'])) {
        if (ar.rule.path !== 'system.attributes.reach.base') continue;
        // Jotun's Heart: with the stance on («when you enter Jotun's Battle Stance, instead of its previous effects...») the +5 is its own toggle's; the stance's
        // toggle turns it on too, so the player does not have to tick the two
        const byStance = stanceOn && JSON.stringify(ar.rule.predicate ?? '').includes('jotuns-heart-reach');
        if (!byStance && evaluateSheetPredicate(ar.rule.predicate, factsForRule(facts, ar)) !== 'pass') continue;
        const value = numberOf(resolveSelectionRef(ar.rule.value, ar.selections));
        if (value !== undefined) reach = applyMode(reach, ar.rule.mode, value);
    }
    if (hasStanceCard(character, 'assume-earths-mantle')) {
        const size = getCharacterSize(character, { beforeMantle: true });
        if (size === 'tiny') return reach + 10;
        if (size === 'small' || size === 'medium') return reach + 5;
    }
    return reach;
}

/**
 * The reach of a melee Strike in feet, or null for a ranged one (the Strike has a range increment: its range is shown instead). The weapon's `reach` trait adds 5 ft.
 * `traits` are the effective traits of the Strike (a feat can give the trait).
 */
export function getStrikeReach(character: Character, weapon: { range: number | null | undefined; hands?: number; instanceId?: string }, traits: readonly string[]): number | null {
    if (isRangedWeapon({ range: weapon.range ?? null })) return null;
    const fixed = fixedReachFt(traits);
    if (fixed !== undefined) return fixed;
    const base = getCharacterReach(character);
    const hasReachTrait = traits.some(t => t.toLowerCase() === 'reach');
    // Compliant Gold (Exemplar feat 12; War of Immortals r. 1760): for the weapon of the imbued ikon, with the spark in it, that already had the reach trait: +10 instead of the
    // usual +5 (passive: no switch; Foundry approximates it with +5 to the whole actor)
    const reach = base + (hasReachTrait ? 5 + compliantGoldExtraReach(character, weapon.instanceId) : 0);
    // Jotun's Battle Stance: «when you wield a melee weapon that requires two hands and doesn't have reach, the weapon gains a reach of 10 feet». With Jotun's Heart
    // the stance works differently (+5 ft to every weapon and the fist: handled in getCharacterReach), so the 10 ft rule does not stack on it
    if (weapon.hands === 2 && !hasReachTrait && !hasJotunsHeart(character) && isJotunBattleStanceOn(character)) return Math.max(reach, 10);
    return reach;
}

/** The toggle atom of Jotun's Battle Stance (the one Jotun's Heart's own rules read: `self:effect:jotuns-battle-stance`), stored in `activeToggles` */
export const JOTUN_STANCE_TOGGLE = 'self:effect:jotuns-battle-stance';

/** Name of the stance as the feat is called (translated feat data, not a hand-written string): the label of the card's checkbox */
export function jotunStanceName(language: string): string {
    const name = getFeatById("jotun's-battle-stance")?.name ?? "Jotun's Battle Stance";
    return language === 'it' ? getContentNameIt('feat', name) ?? name : name;
}

/** The character has Jotun's Battle Stance (feat of the Jotunborn, level 5), active (not an inactive archetype slot) and reached */
export function hasJotunBattleStance(character: Character): boolean {
    return getEffectiveFeats(character).some(f => (f.level ?? 0) <= (character.level || 1) && getFeatById(f.featId)?.id === "jotun's-battle-stance");
}

/** The player entered the stance: the feat is there and its toggle (on the weapon card) is on. The toggle of a character without the feat does nothing */
export function isJotunBattleStanceOn(character: Character, facts = buildSheetFacts(character)): boolean {
    return hasJotunBattleStance(character) && evaluateSheetPredicate(JOTUN_STANCE_TOGGLE, facts) === 'pass';
}

/** Jotun's Heart (Jotunborn 17) is active: its `CreatureSize` rule makes the character Huge */
function hasJotunsHeart(character: Character): boolean {
    return getActiveRules(character, ['CreatureSize']).some(ar => ar.source.slug === 'jotuns-heart');
}
