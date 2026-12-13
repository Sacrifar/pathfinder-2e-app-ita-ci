/**
 * Ticks of the weapon traits that need the player's situation (Player Core, weapon traits), for EVERY weapon that has them:
 *
 *  - Backswing: "You can use this weapon to take a swing after a miss: when you attack with it after missing with it earlier in the same turn,
 *    you gain a +1 circumstance bonus to the attack roll." → a tick on the attack roll (the player arms it when the situation holds).
 *  - Forceful: "This weapon becomes more dangerous as you build momentum. When you attack with it more than once on your turn, you gain a
 *    circumstance bonus to damage with that weapon equal to the number of weapon damage dice on your second attack, and equal to double the
 *    number of weapon damage dice on any subsequent attack." → a damage tick for the 2nd and one for the 3rd (and later) attack, alternatives,
 *    both manual: the rule counts the attacks made WITH THIS WEAPON in the turn, which the attack button (MAP of any weapon) does not know.
 *
 *  - Jousting: "When mounted, if you moved at least 10 feet on the action before your attack, add a circumstance bonus to damage for that attack equal
 *    to the number of damage dice for the weapon." → a damage tick, manual: the sheet knows neither the mount nor the movement. The other half of the
 *    trait, the die in one hand, is the grip (weaponJousting.ts). The dice are the same in one or two hands (striking runes count).
 *
 * The traits reach here through the effective traits of the Strike (getStrikeTraits: the weapon's own, a feat's toggle such as Follow-Up Assault).
 * The damage bonus is a circumstance bonus: it is doubled on a critical hit like the rest of the damage, and the usual stacking applies.
 */
import type { Character } from '../types';
import type { OptionalRollModifier } from './situationalEffects';
import { isStrikeTraitToggleOn } from './strikeTraitToggles';
import { hasJoustingTrait } from './weaponJousting';

export function getWeaponTraitTicks(character: Character, traits: string[], weaponDice: number, potency = 0): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    // Backstabber (Player Core): "When you hit an off-guard creature, this weapon deals 1 precision damage in addition to its normal damage.
    // The precision damage increases to 2 if the weapon is a +3 weapon." Precision damage doubles on a critical hit like the rest. The target's
    // condition is a table fact (the sheet has no target), so it is a tick the player arms; Expert Backstabber (AdjustModifier multiply on the slug `backstabber`) would double it: not read yet.
    if (traits.includes('backstabber')) {
        out.push({
            id: 'trait-backstabber', name: 'Backstabber', bonus: potency >= 3 ? 2 : 1, bonusType: 'precision', selectors: ['damage'], conditions: ['off-guard'],
            source: 'Backstabber', sourceIt: 'Pugnalata alle spalle',
        });
    }
    if (traits.includes('backswing')) {
        out.push({
            id: 'trait-backswing', name: 'Backswing', bonus: 1, bonusType: 'circumstance', selectors: ['attack'], conditions: [],
            reminderText: 'After a miss with this weapon earlier this turn',
            reminderTextIt: 'Dopo un Colpo mancato con quest\'arma in questo turno',
            // Follow-Up Assault requires a Strike that just missed: its Strike always has the bonus
            ...(isStrikeTraitToggleOn(character, 'follow-up-assault') ? { armOnAttack: true } : {}),
            source: 'Backswing', sourceIt: 'Colpo di ritorno',
        });
    }
    if (traits.includes('forceful') && weaponDice > 0) {
        const ids = ['trait-forceful-2', 'trait-forceful-3'];
        out.push(
            {
                id: ids[0], name: 'Forceful (2nd attack)', bonus: weaponDice, bonusType: 'circumstance', selectors: ['damage'], conditions: [],
                exclusiveWith: [ids[1]],
                source: 'Forceful (2nd attack)', sourceIt: 'Vigorosa (2° attacco)',
            },
            {
                id: ids[1], name: 'Forceful (3rd attack)', bonus: 2 * weaponDice, bonusType: 'circumstance', selectors: ['damage'], conditions: [],
                exclusiveWith: [ids[0]],
                source: 'Forceful (3rd attack)', sourceIt: 'Vigorosa (3° attacco)',
            },
        );
    }
    if (hasJoustingTrait(traits) && weaponDice > 0) {
        out.push({
            id: 'trait-jousting', name: 'Jousting', bonus: weaponDice, bonusType: 'circumstance', selectors: ['damage'], conditions: [],
            reminderText: 'Mounted, and you moved at least 10 feet on the action before this Strike',
            reminderTextIt: 'In sella, dopo esserti mosso di almeno 3 m con l\'azione precedente a questo Colpo',
            source: 'Jousting', sourceIt: 'Giostra',
        });
    }
    return out;
}

/**
 * The ticks an attack roll arms by itself (Backswing under Follow-Up Assault), once per dice window: `wasDone` says the tick was already armed
 * automatically in this window, so the player can switch it off and the next roll does not put it back.
 */
export function autoArmOnAttack(mods: OptionalRollModifier[], wasDone: (id: string) => boolean): OptionalRollModifier[] {
    return mods.filter(m => m.armOnAttack && !wasDone(m.id));
}
