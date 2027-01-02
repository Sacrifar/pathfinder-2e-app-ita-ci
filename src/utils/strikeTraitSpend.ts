/**
 * The single-action toggles (Follow-Up Assault, Wolf Drag) are spent by the Strike that opens the dice window (WeaponsPanel.handleOpenWeaponDiceBox):
 * the window already carries their traits and ticks, so they are switched off there, in ONE character update. The Rage and the stance stay.
 * Returns the updated character, or null when this Strike spends nothing.
 */
import type { Character } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { CROSSBOW_CRACK_SHOT_TOGGLE } from './rangeToggles';
import { crackShotApplies } from './crossbowCrackShot';
import { STRIKE_TRAIT_TOGGLES, strikeTraitTogglesSpentBy, type StrikeToggleWeapon } from './strikeTraitToggles';

export function spendSingleUseStrikeToggles(character: Character, weapon: StrikeToggleWeapon & { group?: string; instanceId?: string }): Character | null {
    const spent = strikeTraitTogglesSpentBy(character, weapon);
    if (weapon.range && character.activeToggles?.includes('snipers-aim')) spent.push('snipers-aim');
    if (weapon.group === 'crossbow' && character.activeToggles?.includes(CROSSBOW_CRACK_SHOT_TOGGLE)
        && crackShotApplies(character, weapon.instanceId ?? weapon.id)) spent.push(CROSSBOW_CRACK_SHOT_TOGGLE);
    if (spent.length === 0) return null;
    const off = spent.reduce((c, slug) => setSituationToggle(c, slug, false), character);
    // A spent activation can mark itself «used» (Chimera Flail's Pouncing Whirl)
    const marked = spent.flatMap(slug => STRIKE_TRAIT_TOGGLES.find(d => d.slug === slug)?.setsOnSpend ?? []).reduce((c, atom) => setSituationToggle(c, atom, true), off);
    return recalculateCharacter(marked);
}
