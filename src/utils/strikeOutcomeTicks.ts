/**
 * Where the outcome notes of a Strike that have no tick of their own come from (the texts: strikeOutcomeNotes.ts):
 *  - `getStrikeOutcomeNoteTicks`: ticks armed by the player for the Strike that uses the feat, the ammunition or the effect (Loose Cannon, Five-Gods Ram,
 *    Implement's Interruption, Meteor Shot, Blink Charge, Energizing Lattice): they carry the notes and, where it does not depend on the target, the damage
 *    of the action (Loose Cannon's bonus, the 6d6 of the Lattice, the 2d8 of Blink Charge). Built per weapon, never
 *    in the general situational panel: a tick like this has no meaning outside a Strike. Energizing Lattice and Blink Charge are not effects of the effect
 *    library, so the armor the character carries and the spell they have are the condition for their tick;
 *  - `getStrikeOutcomeNotes`: notes every Strike of the weapon carries with no tick (the Pernicious Spore Bomb, a Strike under Desperate Swing).
 */
import type { Character } from '../types';
import { weaponStrikeNotes } from './weaponStrikeNotes';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getEffectById } from '../data/effectLibrary';
import { getFeatById } from '../data/pf2e-loader';
import { evaluateRuleNumber } from './ruleValues';
import { hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { activeEquipment } from './grantedItemsActive';
import { isRangedWeapon } from './pf2e-math';
import { hasImplementAdeptBenefit, isWeaponImplement } from './thaumaturgeImplement';
import type { OptionalRollModifier, OutcomeNote } from './situationalEffects';
import {
    blinkChargeNotes, desperateSwingNotes, energizingLatticeNotes, fiveGodsRamNotes, implementsInterruptionNotes, looseCannonNotes, meteorShotNotes,
    METEOR_SHOTS, SPORE_BOMBS, sporeBombNotes, type SourcedOutcomeNote,
} from './strikeOutcomeNotes';

/** The effect of the library that is switched on, by name (the effect being on is the activation the player did) */
function activeEffectNamed(character: Character, name: string) {
    for (const effect of character.activeEffects ?? []) {
        const def = getEffectById(effect.effectId);
        if (def && def.name === name) return { effect, def };
    }
    return undefined;
}

const attackTick = (id: string, name: string, nameIt: string, notes: OutcomeNote[]): OptionalRollModifier => ({
    id, name, bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: [], source: name, sourceIt: nameIt, outcomeNotes: notes,
});

const isFirearm = (weapon: Pick<LoadedWeapon, 'group'>) => String(weapon.group ?? '').toLowerCase() === 'firearm';

const DEADLY_AIM_ID = 'enPAJ1oSDutts7ic'; // deadly-aim
const ENERGIZING_LATTICE_ID ='AqVJOBjXbeao5An7'; // energizing-lattice
const BLINK_CHARGE_ID = 'TDaMnCtZ72uyYrz8'; // blink-charge

/** The character has the spell (known, prepared in a slot, or innate), by Foundry `_id` or slug */
function knowsSpell(character: Character, rawId: string, slug: string): boolean {
    const is = (id: unknown) => id === rawId || id === slug;
    const casting = character.spellcasting;
    return !!casting && ((casting.knownSpells ?? []).some(is) || (casting.preparedSpells ?? []).some(p => is(p.spellId))
        || (casting.innateSpells ?? []).some(p => is(p.spellId)) || Object.values(casting.preparedSlots ?? {}).some(slots => slots.some(s => is((s as { spellId?: string })?.spellId))));
}

/**
 * The tick IS the use of the action: where the action's damage does not depend on the target it carries it too (a damage tick, armed before the attack roll; its
 * notes ride with it: strikeOutcomeNotes.ts), otherwise it is a zero tick on the attack roll that only carries the notes.
 * `weaponDice` is the number of weapon damage dice of this Strike (Loose Cannon's bonus); `existing` the ticks the Strike already has (a feat's own roll
 * option can already give one: Loose Cannon with its option on gets its notes by `attachOutcomeNotes`, not a second tick).
 */
export function getStrikeOutcomeNoteTicks(character: Character, weapon: LoadedWeapon, ctx: { weaponDice: number; instanceId?: string; existing?: OptionalRollModifier[] }): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    const ranged = isRangedWeapon(weapon);
    // Loose Cannon (Alkenstar Agent 4): a ranged Strike with a firearm; circumstance bonus to damage equal to the number of weapon damage dice
    if (ranged && isFirearm(weapon) && characterHasEffectiveFeatId(character, 'loose-cannon', 'Jk6gZzXEABiX5A0S') && !(ctx.existing ?? []).some(m => m.source === 'Loose Cannon')) {
        out.push({
            ...attackTick('strike-loose-cannon', 'Loose Cannon', 'Cannone Impazzito', looseCannonNotes()),
            bonus: ctx.weaponDice, bonusType: 'circumstance', selectors: ['damage'],
        });
    }
    // Deadly Aim (Ranger 8, flourish): ONE ranged Strike at −2 to the attack and +4 (+6 from level 11, +8 from 15) circumstance to the damage. One tick for both
    // rolls (−2 on the ranged attack roll, the bonus on the damage roll), spent once both were rolled; never on a melee weapon or the Fist
    if (ranged && characterHasEffectiveFeatId(character, 'deadly-aim', DEADLY_AIM_ID)) {
        // The numbers are the talent's own rules (the penalty and the level formula of its Foundry data), not a table of levels here
        const rules = (getFeatById(DEADLY_AIM_ID)?.rules ?? []) as Array<{ key?: string; selector?: unknown; value?: unknown }>;
        const attackPenalty = evaluateRuleNumber(rules.find(r => r.key === 'FlatModifier' && r.selector === 'attack')?.value, character);
        const damageBonus = evaluateRuleNumber(rules.find(r => r.key === 'FlatModifier' && r.selector === 'strike-damage')?.value, character);
        if (attackPenalty !== undefined && damageBonus !== undefined) {
            out.push({
                id: 'strike-deadly-aim', name: 'Deadly Aim', source: 'Deadly Aim', sourceIt: 'Mira Letale', conditions: [],
                bonus: damageBonus, bonusType: 'circumstance',
                selectors: ['ranged-attack', 'damage'], bonusBySelector: { 'ranged-attack': attackPenalty }, sharedAcross: ['ranged-attack', 'damage'],
                reminderText: 'A flourish: −2 to the attack roll, +4/+6/+8 circumstance to the damage of this ranged Strike (against your hunted prey)',
                reminderTextIt: 'Un\'Ostentazione: −2 al tiro per colpire, +4/+6/+8 di circostanza al danno di questo Colpo a distanza (contro la tua preda cacciata)',
            });
        }
    }
    // Five-Gods Ram (Monk 12, in Rushing Goat Stance): the ramming horn Strike the stance gives
    if (!ranged && (weapon.id === 'stance-ramming-horn' || weapon.name === 'Ramming Horn') && characterHasEffectiveFeatId(character, 'five-gods-ram', 'gq1gGsJDLQuQDrhW')) {
        out.push(attackTick('strike-five-gods-ram', 'Five-Gods Ram', 'Ariete dei Cinque Dei', fiveGodsRamNotes()));
    }
    // Implement's Interruption (Thaumaturge, weapon implement, adept benefit): the reaction's Strike
    // (Dual Class: also when the Thaumaturge is the second class; its first implement is its view's specialization)
    if (hasClassFeatureOf(character, 'Thaumaturge') && hasImplementAdeptBenefit(viewForClass(character, 'Thaumaturge'), 'weapon')
        && isWeaponImplement(viewForClass(character, 'Thaumaturge'), ctx.instanceId)) {
        out.push(attackTick('strike-implements-interruption', 'Implement\'s Interruption', 'Interruzione dell\'Implemento', implementsInterruptionNotes()));
    }
    // Meteor Shot: the ammunition the character carries, fired from a firearm
    if (ranged && isFirearm(weapon)) {
        const owned = activeEquipment(character.equipment).map(e => e.id);
        for (const v of METEOR_SHOTS.filter(m => owned.includes(m.id))) {
            out.push(attackTick(`strike-meteor-shot-${v.id}`, v.name, v.nameIt, meteorShotNotes(v)));
        }
    }
    // Energizing Lattice (armor): the Strike that releases the energy, +6d6 force damage; its effect is not in the effect library, so the armor the character WEARS
    // is the condition (not the one in the pack): the armor equipped from the Defense panel (`equippedArmor`; the inventory flag `worn` is not set by it)
    if (character.equippedArmor === ENERGIZING_LATTICE_ID) {
        out.push({
            ...attackTick('strike-energizing-lattice', 'Energizing Lattice', 'Reticolo Energizzante', energizingLatticeNotes()),
            dice: '6d6', diceType: 'force', selectors: ['damage'],
        });
    }
    // Blink Charge (spell, rank 5): the Strike after the teleport, for a character who has the spell (its effect is not in the effect library either). The extra
    // damage is the one of rank 5 (2d8 force: it is +1d8 for every 2 ranks above), declared on the tick: the rank the spell is cast at is not known here
    if (knowsSpell(character, BLINK_CHARGE_ID, 'blink-charge')) {
        out.push({
            ...attackTick('strike-blink-charge', 'Blink Charge', 'Carica di Balzo', blinkChargeNotes()),
            dice: '2d8', diceType: 'force', selectors: ['damage'],
            reminderText: 'The 2d8 force damage is the one of a rank 5 spell: add 1d8 for every 2 ranks above 5th by hand. On a critical success the damage is doubled; on a failure the Strike deals no damage',
            reminderTextIt: 'I 2d8 danni da forza sono quelli di un incantesimo di grado 5: aggiungi a mano 1d8 ogni 2 gradi oltre il 5°. Con un successo critico il danno è doppio; con un fallimento il Colpo non infligge danni',
        });
    }
    return out;
}

export function getStrikeOutcomeNotes(character: Character, weapon: LoadedWeapon): SourcedOutcomeNote[] {
    const out = weaponStrikeNotes(character, weapon);
    const bomb = SPORE_BOMBS.find(b => b.id === weapon.id);
    if (bomb) out.push(...sporeBombNotes(bomb).map(n => ({ ...n, source: bomb.name, sourceIt: bomb.nameIt })));
    if (activeEffectNamed(character, 'Desperate Swing')) out.push(...desperateSwingNotes().map(n => ({ ...n, source: 'Desperate Swing', sourceIt: 'Colpo Disperato' })));
    // The effects on this very weapon (weaponChoiceEffects.ts): their texts travel on the Strike's copy of it
    out.push(...weapon.effectNotes ?? []);
    return out;
}
