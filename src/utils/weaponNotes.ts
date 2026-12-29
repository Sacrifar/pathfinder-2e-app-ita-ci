/**
 * Where the `Note` rules of a weapon show. Foundry writes them as language keys with no text in the data, so each text is written by hand from
 * the weapon's own description (as for the outcome notes of a Strike, strikeOutcomeNotes.ts):
 *  - a note on a Strike: `getStrikeOutcomeNotes` (strikeOutcomeTicks.ts), shown under the outcome of the Strike (Pernicious Spore Bomb);
 *  - a note on a check: a tick with no bonus on that roll, as the Wrestler's grapple feats (wrestlerGrappleTicks.ts): armed, the roll carries the
 *    text. It is offered only while the weapon's own rule works where the weapon is (activeRules: in hand or worn, invested).
 * The coverage check in weaponNotes.test.ts also covers the reminders in weaponStrikeNotes.ts.
 */
import type { Character } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { getActiveRules } from './activeRules';
import type { OptionalRollModifier } from './situationalEffects';
import { SPORE_BOMBS } from './strikeOutcomeNotes';
import { hasWeaponStrikeNote } from './weaponStrikeNotes';

interface CheckNote { selector: string; condition: string; text: string; textIt: string }

/** Scalding Gauntlets: «A creature you grab or restrain while wearing the gauntlets must succeed at a Fortitude save or take … persistent fire damage and be Sickened 1» */
const scalding = (dc: number, dice: string): CheckNote => ({
    selector: 'skill-athletics', condition: 'action:grapple',
    text: `A creature you grab or restrain attempts a DC ${dc} Fortitude save: on a failure it takes ${dice} persistent fire damage and is Sickened 1; it is then temporarily immune to being sickened by the gauntlets for 1 hour`,
    textIt: `La creatura che afferri o trattieni tira su Tempra CD ${dc}: se fallisce subisce ${dice} danni persistenti da fuoco ed è Nauseato 1; poi per 1 ora i guanti non possono nausearla di nuovo`,
});

const WEAPON_CHECK_NOTES: Record<string, CheckNote> = {
    'Scalding Gauntlets': scalding(26, '2d6'),
    'Scalding Gauntlets (Greater)': scalding(28, '2d6'),
    'Scalding Gauntlets (Major)': scalding(32, '3d6'),
    'Scalding Gauntlets (True)': scalding(36, '4d6'),
};

export function hasShownWeaponNote(weapon: LoadedWeapon): boolean {
    return weapon.name in WEAPON_CHECK_NOTES || SPORE_BOMBS.some(b => b.id === weapon.id) || hasWeaponStrikeNote(weapon);
}

/** The notes on a check of the weapons whose rule works now */
export function getWeaponNoteTicks(character: Character): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    for (const { source } of getActiveRules(character, ['Note'])) {
        const note = source.kind === 'item' && source.slot === 'weapon' ? WEAPON_CHECK_NOTES[source.name] : undefined;
        const id = `item:${source.id}:note`;
        if (!note || out.some(m => m.id === id)) continue;
        const italian = getContentNameIt('equipment', source.name);
        out.push({
            id, name: source.name, bonus: 0, bonusType: 'untyped', selectors: [note.selector], conditions: [note.condition],
            degreeNote: note.text, degreeNoteIt: note.textIt, source: source.name, ...(italian ? { sourceIt: italian, nameIt: italian } : {}),
        });
    }
    return out;
}
