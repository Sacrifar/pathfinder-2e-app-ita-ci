import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { OptionalRollModifier } from './situationalEffects';
import { getBombSplashDamage } from './alchemistBombs';
import { hasArtokussFire } from './alchemistSimpleFeats';
import { classViewOf } from './classFeatureOf';

/**
 * The persistent and the splash damage of an alchemical bomb as rolls of their own on its Strike (lotto fix QA R3).
 *
 * Player Core 2, «Splash Trait»: «A splash weapon or effect deals any listed splash damage to the target on a failure, success, or critical success and to all other creatures within 5 feet
 * of the target on a success or critical success … You don't multiply splash damage on a critical hit.» and the example «if you throw a lesser acid flask and hit your target, that creature
 * takes 1 acid damage, 1d6 persistent acid damage, and 1 acid splash damage … On a critical hit, the target takes 2 acid damage and 2d6 persistent acid damage, but the splash damage is still 1».
 * So the persistent roll is doubled / tripled like the Strike's damage (`PersistentStrikeButtons`: normal / ×2 / ×3) and the splash is a roll of its own, never in the total and never multiplied.
 *
 * Artokus's Fire (Lost Omens Legends): «The alchemist's fire deals 1d4 persistent fire damage in addition to what the alchemist fire would normally cause (for instance, a moderate alchemist's
 * fire deals 1d4+2 persistent fire damage)»: ONE combined roll (the persistent damage of one bomb, not a second source), offered next to the bomb's plain persistent roll because the additive
 * belongs to the single bomb the alchemist crafted with it: the player picks the roll of the bomb thrown.
 */
const isAlchemistsFire = (w: Pick<LoadedWeapon, 'name'>) => /^alchemist'?s fire\b/i.test(w.name);

export function getBombOwnModifiers(character: Character, weapon: Pick<LoadedWeapon, 'name' | 'nameIt' | 'group' | 'damageType' | 'bombPersistent' | 'bombSplash'>): OptionalRollModifier[] {
    if (String(weapon.group ?? '').toLowerCase() !== 'bomb') return [];
    const out: OptionalRollModifier[] = [];
    // The Italian rows say the bomb in Italian too (QA wave 3, FL-4: «Alchemist's Fire (Lesser): persistente»); `source` stays the English name.
    // The sources are only the bomb's name: the buttons already say «Persistent damage» / «Splash damage», with amount and type
    const nameIt = weapon.nameIt || weapon.name;
    const persistent = weapon.bombPersistent;
    if (persistent) {
        // «1d6 persistent acid» (faces) or a flat «1 persistent fire» (no faces)
        const dice = persistent.faces ? `${persistent.number}d${persistent.faces}` : undefined;
        const flat = persistent.faces ? 0 : persistent.number;
        const base = { bonus: flat, bonusType: 'untyped', selectors: ['damage'], conditions: [] as string[], damageType: persistent.type, persistent: true as const };
        out.push({ ...base, id: 'bomb:persistent', name: `${weapon.name}: persistent`, sourceIt: nameIt, source: weapon.name, ...(dice ? { persistentDice: dice } : {}) });
        // Artokus's Fire on an alchemist's fire: the bomb's persistent plus 1d4, one roll
        if (isAlchemistsFire(weapon) && hasArtokussFire(character)) {
            out.push({
                ...base, id: 'alchemist:artokuss-fire', name: "Artokus's Fire (+1d4 persistent fire, with the bomb's own)", sourceIt: 'Fuoco di Artokus (con quello della bomba)',
                // «with the bomb's own»: this roll replaces the bomb's plain persistent one, never both
                source: "Artokus's Fire (with the bomb's own)", persistentDice: [dice, '1d4'].filter(Boolean).join('+'),
            });
        }
    }
    if (weapon.bombSplash && weapon.bombSplash > 0) {
        // The alchemist's own splash features (Bomber, Calculated Splash, Expanded Splash) raise the item's value; anyone else deals what the item lists
        // Dual Class: the Alchemist may be the second class (its view holds the research field)
        const alchemist = classViewOf(character, 'Alchemist');
        const amount = alchemist ? getBombSplashDamage(alchemist, weapon.bombSplash) : weapon.bombSplash;
        out.push({
            id: 'bomb:splash', name: `${weapon.name}: splash`, sourceIt: nameIt, source: weapon.name, bonus: amount, bonusType: 'untyped',
            selectors: ['damage'], conditions: [], damageType: weapon.damageType, splash: true,
        });
    }
    return out;
}
