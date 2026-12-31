/**
 * Fist unarmed Strike (Remaster, Player Core): every character has a fist (1d4 bludgeoning, agile, finesse,
 * nonlethal, unarmed) that uses unarmed proficiency. The Monk's Powerful Fist class feature (or Martial Artist Dedication) (Foundry
 * `powerful-fist`, level 1) raises the damage die to d6 and removes the -2 penalty for lethal attacks, so the
 * nonlethal trait is not shown for a Monk.
 */

import type { Character, WeaponRunes } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getFeatById, getGear, getHeritageById, getWeapons } from '../data/pf2e-loader';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { hasClassFeatureOf } from './classFeatureOf';
import { isAnimalFeatureStrike, getAnimalStrengthRunes } from './rangerFeatEffects';
import { getEffectiveFeats } from './featSlotUsage';

export const FIST_WEAPON_ID = 'fist';

type FistSubject = Pick<Character, 'classId'> & Partial<Pick<Character, 'feats' | 'level' | 'heritageId' | 'variantRules'>>;

/** Sources (feat / heritage names) that raise the fist to 1d6 and drop the nonlethal trait (Powerful Fist and equivalents). */
// (Hand of the Lich: "The damage die for your fist increases to 1d6 ... and it loses the nonlethal trait"; its magical trait comes from its ItemAlteration, strikeAlterationTraits)
export const FIST_D6_SOURCES: ReadonlySet<string> = new Set([
    'Martial Artist Dedication', 'Monk Dedication', 'Spirit Warrior Dedication', 'Arcane Fists', 'Mummy Dedication',
    'Ferrousoul', 'Warrior Automaton', 'Warrior Jotunborn', 'Hand of the Lich',
]);
/** Sources that only drop the nonlethal trait (the die stays d4). */
const FIST_LETHAL_SOURCES = new Set(['Iron Fists', 'Zombie Dedication']);
/**
 * Sources whose unarmed attacks deal void damage instead of bludgeoning (their `DamageDice` `override.damageType` on `fist-base-damage` / on `strike-damage` with `unarmed`):
 * Hand of the Lich («it deals void damage instead of bludgeoning damage»), Ghost Dedication (the ghost's unarmed attacks; the granted Strikes: grantedUnarmedStrikes.ts)
 */
export const FIST_VOID_SOURCES: ReadonlySet<string> = new Set(['Hand of the Lich', 'Ghost Dedication']);

function fistSourceNames(character: FistSubject): string[] {
    const level = character.level ?? 20;
    // getEffectiveFeats: niente talenti inattivi; il livello (default 20 se manca) lo controlla il filtro qui
    const names = getEffectiveFeats(character).filter(f => f.level <= level).map(f => getFeatById(f.featId)?.name ?? '');
    const heritage = character.heritageId ? getHeritageById(character.heritageId)?.name : undefined;
    return heritage ? [...names, heritage] : names;
}

/** Powerful Fist (Monk) or an equivalent grant: d6 fist and no penalty for lethal unarmed attacks. */
export function hasPowerfulFist(character: FistSubject): boolean {
    // Dual Class: the Monk may be the second class
    if (hasClassFeatureOf(character as Character, 'Monk')) return true;
    return fistSourceNames(character).some(n => FIST_D6_SOURCES.has(n));
}

/** Arcane Fists (Magus feat, level 1): fist die d6, no -2 for lethal unarmed attacks, unarmed attacks gain the arcane trait. */
export function hasArcaneFistsFeat(character: Partial<Pick<Character, 'feats' | 'level' | 'variantRules'>>): boolean {
    const level = character.level ?? 20;
    return getEffectiveFeats(character).some(f => f.level <= level && (f.featId === 'arcane-fists' || getFeatById(f.featId)?.name === 'Arcane Fists'));
}

/** The character's fist as a weapon definition (never stored in `equipment`). */
export function getFistWeapon(character: FistSubject): LoadedWeapon {
    const arcaneFists = hasArcaneFistsFeat(character);
    const powerful = hasPowerfulFist(character) || arcaneFists;
    const lethal = powerful || fistSourceNames(character).some(n => FIST_LETHAL_SOURCES.has(n));
    return {
        id: FIST_WEAPON_ID,
        name: 'Fist',
        nameIt: 'Pugno',
        category: 'unarmed',
        group: 'brawling',
        damage: powerful ? '1d6' : '1d4',
        damageType: fistSourceNames(character).some(n => FIST_VOID_SOURCES.has(n)) ? 'void' : 'bludgeoning',
        traits: [...(lethal ? ['agile', 'finesse', 'unarmed'] : ['agile', 'finesse', 'nonlethal', 'unarmed']), ...(arcaneFists ? ['arcane'] : [])],
        rarity: 'common',
        hands: 0,
        bulk: 0,
        priceGp: 0,
        range: null,
        reload: '',
        level: 0,
        description: '',
    };
}

/** Foundry `_id` of Handwraps of Mighty Blows (slug handwraps-of-mighty-blows). */
export const HANDWRAPS_ID = 'FNDq4NFSN0g2HKWO';

/**
 * The character's Handwraps of Mighty Blows inventory entry, if any. With two copies the invested one is the one that counts (the old pair kept in the
 * backpack must not hide the new one: its runes are the ones the Fist uses); with none invested, the first.
 */
export function getHandwrapsItem<T extends { id: string; invested?: boolean }>(
    character: { equipment?: T[] }
): T | undefined {
    const copies = (character.equipment ?? []).filter(e => e.id === HANDWRAPS_ID);
    return copies.find(e => e.invested) ?? copies[0];
}

/**
 * Runes of the handwraps. They only work while worn and invested; they then apply to ALL the
 * character's unarmed attacks. resolveUnarmedRunes checks property runes per Strike.
 */
export function getHandwrapsRunes(
    character: { equipment?: { id: string; invested?: boolean; runes?: unknown }[] }
): WeaponRunes | undefined {
    const item = getHandwrapsItem(character);
    if (!item || !item.invested) return undefined;
    return (item.runes as WeaponRunes | undefined) ?? undefined;
}

type UnarmedStrike = { category: string } & Partial<Pick<LoadedWeapon, 'id' | 'damageType' | 'range' | 'traits' | 'meleeUsage'>>;

// Foundry "Crushing (Greater)" -> catalog id crushingGreater. Keep saved aliases and unknown runes intact.
const usages = new WeakMap<ReturnType<typeof getGear>, Map<string, string>>();
function runeUsages() {
    const gear = getGear();
    let index = usages.get(gear);
    if (!index) {
        index = new Map();
        for (const item of gear) {
            if (item.usage?.startsWith('etched-onto-')) index.set(item.name.toLowerCase().replace(/[^a-z0-9]/g, ''), item.usage);
        }
        usages.set(gear, index);
    }
    return index;
}

/** Handwraps and combination weapons share fundamentals, but properties must fit the current usage. */
function sharedRunes(weapon: UnarmedStrike, runes?: WeaponRunes): WeaponRunes | undefined {
    if (!runes?.propertyRunes?.length || weapon.damageType === undefined) return runes;
    const usage = runeUsages();
    const melee = !weapon.range;
    const slashing = weapon.damageType === 'slashing';
    const edged = slashing || weapon.damageType === 'piercing';
    const propertyRunes = runes.propertyRunes.filter(key => {
        const id = PROPERTY_RUNES[key]?.id ?? key;
        // Legacy properties without a local Foundry usage.
        if (id === 'serrating') return slashing;
        if (['bloodbane', 'bloodbaneGreater', 'kinWarding'].includes(id)) return false;
        switch (usage.get(id.toLowerCase())) {
            case 'etched-onto-piercing-or-slashing-melee-weapon': return melee && edged;
            case 'etched-onto-piercing-or-slashing-weapon': return edged;
            case 'etched-onto-slashing-melee-weapon': return melee && slashing;
            case 'etched-onto-bludgeoning-weapon': return weapon.damageType === 'bludgeoning';
            case 'etched-onto-melee-weapon': return melee;
            case 'etched-onto-melee-weapon-monk': return melee && weapon.traits?.includes('monk');
            case 'etched-onto-thrown-weapon': return weapon.traits?.some(t => /^thrown(?:-\d+)?$/.test(t));
            case 'etched-onto-clan-dagger': return false;
            default: return true;
        }
    });
    return propertyRunes.length === runes.propertyRunes.length ? runes : { ...runes, propertyRunes };
}

/** Choose one whole rune set before filtering shared properties. Never change an item's built-in runes. */
export function resolveUnarmedRunes(
    character: { equipment?: { id: string; invested?: boolean; runes?: unknown }[] },
    weapon: UnarmedStrike,
    ownRunes?: WeaponRunes
): WeaponRunes | undefined {
    if (weapon.category !== 'unarmed') return weapon.meleeUsage ? sharedRunes(weapon, ownRunes) : ownRunes;
    // Animal Strength: the runes of a carried weapon replace the other sources on Animal Feature's claws / jaws
    if (isAnimalFeatureStrike(weapon)) {
        const borrowed = getAnimalStrengthRunes(character as Character);
        if (borrowed) return sharedRunes(weapon, borrowed);
    }
    const handwraps = getHandwrapsRunes(character);
    if (!(ownRunes && Object.keys(ownRunes).length > 0)) return sharedRunes(weapon, handwraps);
    // An unarmed weapon with runes of its own (Bloodknuckles: +1 striking wounding) next to worn handwraps: both are `usage: worngloves` (GM Core, Usage: one pair at a time) and
    // Bloodknuckles are handwraps themselves, so the runes are never mixed (that would be an item that does not exist): ONE whole set holds, the one with the better potency, then
    // striking (the own set on a tie), with its own property runes only. (The «use the handwraps' item bonus if it's higher» is Improvised Pummel's rule, for improvised weapons.)
    return handwraps && betterRuneSet(ownRunes, handwraps) === handwraps ? sharedRunes(weapon, handwraps) : ownRunes;
}

/**
 * The Strike is made with a glove item (`usage: worngloves`: Bloodknuckles…) AND the inventory holds a second worn `worngloves` item (Handwraps of Mighty Blows, invested):
 * two pairs of gloves, only one rune set holds (the card says so). Read from the inventory, never from the resolved runes (the Fist and the granted Strikes of anyone who wears
 * handwraps carry the handwraps' runes and are not a second pair).
 */
export function hasSecondGlovePair(
    character: { equipment?: { id: string; worn?: boolean; wielded?: unknown; invested?: boolean }[] },
    weapon: { id?: string }
): boolean {
    const usage = (id: string) => getWeapons().find(w => w.id === id)?.usage;
    // worn OR wielded: the Strike card of an unarmed weapon comes from `wielded`, as the choice of the rune set
    const worn = (character.equipment ?? []).filter(e => (e.worn || e.wielded) && usage(e.id) === 'worngloves' && (e.id !== HANDWRAPS_ID || e.invested));
    return worn.length >= 2 && !!weapon.id && worn.some(e => e.id === weapon.id && e.id !== HANDWRAPS_ID);
}

const STRIKING_RANKS: readonly string[] = ['striking', 'greaterStriking', 'majorStriking', 'mythicStriking'];
const strikingRankOf = (r: string | undefined): number => (r ? STRIKING_RANKS.indexOf(r) + 1 : 0);

/** The whole rune set with the better potency, then the better striking (the first on a tie) */
function betterRuneSet(own: WeaponRunes, other: WeaponRunes): WeaponRunes {
    const potency = (r: WeaponRunes) => r.potencyRune ?? 0;
    if (potency(other) !== potency(own)) return potency(other) > potency(own) ? other : own;
    return strikingRankOf(other.strikingRune) > strikingRankOf(own.strikingRune) ? other : own;
}
