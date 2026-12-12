/**
 * Monk Strike alterations (Foundry `ItemAlteration` / `AdjustStrike` / `CriticalSpecialization` rule elements):
 * Mystic Strikes (magical), Metal Strikes (cold iron + silver), Adamantine Strikes, Effortless Reach (reach),
 * Diamond Fists (forceful + deadly d10, die step up), Deadly Strikes (deadly d10), Golden Body (deadly d12),
 * and the automatic critical specialization of Expert Strikes / Brawling Focus.
 *
 * Applies to unarmed Strikes; Mystic/Metal/Adamantine Strikes (and Brawling Focus) also cover monk-trait weapons
 * when the character has Monastic Weaponry. The class features are read from class + level, the feats by name
 * (slug of the Foundry name), so both `_id` and slug featIds work.
 */

import { hasBrutalityCritSpec } from './barbarianFeatEffects';
import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getFeatById, getAncestryById } from '../data/pf2e-loader';
import { hasClassFeatureOf } from './classFeatureOf';
import { foundrySlug } from './activeRules';
import { getActiveFeats } from './featSlotUsage';
import { getEffectiveToggles } from './situationalToggles';
import { persistentDamageIt } from '../data/damageTypes';
import type { OptionalRollModifier } from './situationalEffects';
import { applyAgileShieldGrip } from './agileShieldGrip';
import { getAbilityModifier } from './pf2e-math';

type StrikeLike = Pick<LoadedWeapon, 'category' | 'group' | 'traits' | 'damage'> & { name?: string; range?: number | null };

/** The Monk class, first or (Dual Class) second */
function isMonk(character: Pick<Character, 'classId'>): boolean {
    return hasClassFeatureOf(character as Character, 'Monk');
}

function hasFeatNamed(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, name: string): boolean {
    const wanted = foundrySlug(name);
    // getActiveFeats: niente talenti inattivi; il livello lo controlla la riga sotto
    return getActiveFeats(character).some(f => {
        if (f.level > character.level) return false;
        const feat = getFeatById(f.featId);
        return !!feat && foundrySlug(feat.name) === wanted;
    });
}

const WATERFOWL_SWORDS = new Set(['dandpatta', 'scimitar', 'talwar', 'zulfikar']);

/**
 * Does the weapon have the monk trait for this character? Its own trait, plus the ones feats grant:
 * Ancestral Weaponry (melee agile/finesse weapons with the ancestry trait; the ancestry chosen is assumed to be the
 * character's own, no choice is stored), Waterfowl Stance (dandpatta, scimitar, talwar, zulfikar while the stance is on)
 * and Shooting Stars Stance (shuriken while the stance is on).
 */
function hasMonkTrait(character: Character, weapon: StrikeLike): boolean {
    if (weapon.traits.includes('monk')) return true;
    if (weapon.category === 'unarmed') return false;
    if (hasFeatNamed(character, 'Ancestral Weaponry') && !weapon.range && (weapon.traits.includes('agile') || weapon.traits.includes('finesse'))) {
        const ancestry = character.ancestryId ? getAncestryById(character.ancestryId) : undefined;
        if (ancestry && weapon.traits.includes(foundrySlug(ancestry.name))) return true;
    }
    const toggles = getEffectiveToggles(character);
    const name = foundrySlug(weapon.name ?? '');
    if (toggles.has('stance:waterfowl-stance') && WATERFOWL_SWORDS.has(name)) return true;
    if (toggles.has('stance:shooting-stars-stance') && name === 'shuriken') return true;
    return false;
}

/** Monk weapon covered by the "monk weapons" half of the rule elements (needs Monastic Weaponry). */
function isMonkWeapon(character: Character, weapon: StrikeLike): boolean {
    return weapon.category !== 'unarmed' && hasMonkTrait(character, weapon) && hasFeatNamed(character, 'Monastic Weaponry');
}

const DEADLY_RE = /^deadly-d(\d+)$/;

function withDeadly(traits: string[], die: number): string[] {
    const current = traits.map(t => DEADLY_RE.exec(t)).find(Boolean);
    if (current && Number(current[1]) >= die) return traits;
    return [...traits.filter(t => !DEADLY_RE.test(t)), `deadly-d${die}`];
}

function addTrait(traits: string[], trait: string): string[] {
    return traits.includes(trait) ? traits : [...traits, trait];
}

const NEXT_DIE: Record<number, number> = { 4: 6, 6: 8, 8: 10, 10: 12 };

/** Foundry `AdjustStrike` materials the Monk's class features add to this Strike (cold iron + silver, adamantine). */
export function getMonkStrikeMaterials(character: Character, weapon: StrikeLike): string[] {
    if (!isMonk(character)) return [];
    if (weapon.category !== 'unarmed' && !isMonkWeapon(character, weapon)) return [];
    const out: string[] = [];
    if (character.level >= 9) out.push('cold-iron', 'silver');   // Metal Strikes
    if (character.level >= 17) out.push('adamantine');            // Adamantine Strikes
    return out;
}

/** The Strike with the Monk's trait, damage-die and material alterations applied (the input is not modified). */
export function applyMonkStrikeAlterations<T extends LoadedWeapon>(input: T, character: Character): T {
    // Agile Shield Grip (shield boss / spikes: die d4 + agile) is no monk feature, but every Strike goes through this one alteration step
    const weapon = applyAgileShieldGrip(input, character);
    const unarmed = weapon.category === 'unarmed';
    const monkWeapon = isMonkWeapon(character, weapon);
    if (!unarmed && !monkWeapon) return weapon;

    let traits = weapon.traits;
    let damage = weapon.damage;
    if (monkWeapon) traits = addTrait(traits, 'monk');

    // Mystic Strikes (class feature, level 3)
    if (isMonk(character) && character.level >= 3) traits = addTrait(traits, 'magical');

    if (unarmed) {
        if (hasFeatNamed(character, 'Effortless Reach')) traits = addTrait(traits, 'reach');
        if (hasFeatNamed(character, 'Diamond Fists')) {
            // Strikes that already had forceful or deadly: weapon damage die up one step
            const had = traits.includes('forceful') || traits.some(t => DEADLY_RE.test(t));
            const m = /^(\d+)d(\d+)(.*)$/.exec(damage);
            if (had && m && NEXT_DIE[Number(m[2])]) damage = `${m[1]}d${NEXT_DIE[Number(m[2])]}${m[3]}`;
            traits = addTrait(withDeadly(traits, 10), 'forceful');
        }
        if (hasFeatNamed(character, 'Deadly Strikes')) traits = withDeadly(traits, 10);
        if (hasFeatNamed(character, 'Golden Body')) traits = withDeadly(traits, 12);
    }

    // the Monk's materials join those the Strike already has (the Sterling Dynamo's silver), no duplicates
    const monkMaterials = getMonkStrikeMaterials(character, weapon);
    const materials = monkMaterials.length > 0 ? [...new Set([...(weapon.materials ?? []), ...monkMaterials])] : [];
    if (traits === weapon.traits && damage === weapon.damage && materials.length === 0) return weapon;
    return { ...weapon, traits, damage, ...(materials.length > 0 ? { materials } : {}) };
}

/**
 * Critical specialization the sheet applies by itself: Expert Strikes (Monk level 5) for brawling unarmed Strikes,
 * Brawling Focus for brawling Strikes and trained monk weapons (with Monastic Weaponry).
 */
export function hasAutoCriticalSpecialization(character: Character, weapon: StrikeLike): boolean {
    if (hasBrutalityCritSpec(character, weapon)) return true; // Barbarian Brutality while raging
    const brawling = weapon.group === 'brawling';
    if (weapon.category === 'unarmed' && brawling && isMonk(character) && character.level >= 5) return true;
    if (!hasFeatNamed(character, 'Brawling Focus')) return false;
    if (brawling) return true;
    return isMonkWeapon(character, weapon);
}

/** Toggle id (in `character.activeToggles`) of Perfected Form on the weapon being used. */
export const PERFECTED_FORM_TOGGLE = 'perfected-form';

/** Perfected Form (Monk class feature, level 19): first Strike of the turn, a d20 below 10 counts as 10 (fortune). */
export function hasPerfectedForm(character: Pick<Character, 'classId' | 'level'>): boolean {
    return isMonk(character) && character.level >= 19;
}

/** Lowest d20 value for the attack roll: 10 while the player ticked Perfected Form for this Strike. */
export function getAttackMinD20(character: Character): number | undefined {
    return hasPerfectedForm(character) && (character.activeToggles || []).includes(PERFECTED_FORM_TOGGLE) ? 10 : undefined;
}

/**
 * Optional damage modifiers of Monk actions (ticked for the Strike that uses them):
 *  - One-Inch Punch: 2 actions = +1 weapon damage die, 3 actions = +2 (doubled at level 10, tripled at 18);
 *    unarmed Strikes and monk weapons with Monastic Weaponry.
 *  - Tiger Slash: in Tiger Stance, a tiger claw Strike deals 2 extra weapon damage dice (3 from level 14).
 * The extra dice are weapon dice, so a critical hit doubles them. (Tiger Slash's push stays text.)
 *  - Tiger Stance: the claw's 1d4 persistent bleed on a critical success, and Tiger Slash's Strength modifier on it, are rolls of their own.
 */
export function getMonkActionStrikeModifiers(character: Character, weapon: StrikeLike & { id?: string }): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    const die = /^\d+d(\d+)/.exec(weapon.damage)?.[1];
    if (!die) return out;
    const covered = weapon.category === 'unarmed' || isMonkWeapon(character, weapon);
    if (covered && hasFeatNamed(character, 'One-Inch Punch')) {
        const mult = character.level >= 18 ? 3 : character.level >= 10 ? 2 : 1;
        for (const [actions, base] of [['2', 1], ['3', 2]] as const) {
            out.push({
                id: `monk-one-inch-punch-${actions}`, name: `One-Inch Punch (${actions} actions)`, bonus: 0, dice: `${base * mult}d${die}`,
                bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'One-Inch Punch', sourceIt: 'Pugno da un Pollice',
            });
        }
    }
    const criticalBleed = (id: string, source: string, sourceIt: string, base: string): OptionalRollModifier => ({
        id, name: source, bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source, sourceIt,
        persistentRoll: { base, multiplies: false, damageType: 'bleed', criticalOnly: true, nonCriticalOnly: false },
    });
    // Tiger Stance: «On a critical success with your tiger claws, if you deal damage, the target takes 1d4 persistent bleed damage»
    if (weapon.id === 'stance-tiger-claw' && getEffectiveToggles(character).has('stance:tiger-stance')) {
        out.push(criticalBleed('monk-tiger-claw-bleed', 'Tiger Stance', 'Posizione della Tigre', '1d4'));
    }
    if (weapon.id === 'stance-tiger-claw' && hasFeatNamed(character, 'Tiger Slash') && getEffectiveToggles(character).has('stance:tiger-stance')) {
        // «If the attack is a critical success and deals damage, add your Strength modifier to the persistent bleed damage from your tiger
        // claw» (Foundry: FlatModifier critical, bleed, tiger-claw-damage). Persistent damage is dealt every round, not in the immediate
        // roll, so it is NOT added to the damage total: a reminder under the Tiger Slash tick (which carries the extra dice) and a roll of
        // its own with the computed value (the tiger claw's own 1d4 plus the Strength modifier), to use instead of the plain 1d4. A
        // Strength modifier of 0 changes nothing: only the plain 1d4.
        const strMod = getAbilityModifier(character.abilityScores?.str ?? 10);
        const bleed = `1d4${strMod > 0 ? '+' : ''}${strMod}`;
        out.push({
            id: 'monk-tiger-slash', name: 'Tiger Slash', bonus: 0, dice: `${character.level >= 14 ? 3 : 2}d${die}`,
            bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Tiger Slash', sourceIt: 'Fendente della Tigre',
            ...(strMod !== 0 ? {
                reminderText: `On a critical hit: persistent bleed ${bleed} (the tiger claw's 1d4 plus your Strength modifier), not in the roll total`,
                reminderTextIt: `Se è un colpo critico: sanguinamento persistente ${bleed} (l'1d4 dell'artiglio di tigre più il tuo modificatore di Forza), non nel totale del tiro`,
            } : {}),
        });
        if (strMod !== 0) out.push(criticalBleed('monk-tiger-slash-bleed', "Tiger Slash (with the claw's 1d4)", "Fendente della Tigre (con l'1d4 dell'artiglio)", bleed));
    }
    const stances = getEffectiveToggles(character);
    // Blazing Talon Surge / Culvert's Collapse: "That Strike deals an additional 1d4 persistent fire / 1d8 bleed damage" (DamageDice category
    // 'persistent'). Persistent damage is not taken right away: the target takes it at the end of its turns, then attempts a DC 15 flat check to
    // end it (Player Core, "Persistent Damage Rules"; like normal damage it is doubled on a critical hit). So it is a reminder with the computed
    // value (`persistentDamageReminder`), never part of the roll total.
    const persistentDamageReminder = (id: string, feat: string, featIt: string, dice: string, type: string): OptionalRollModifier => {
        return {
            id, name: feat, bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: `+${dice} persistent ${type} damage (×2 on a critical hit), taken at the end of the target's turns: not part of this roll's total`,
            degreeNoteIt: `+${persistentDamageIt(dice, [type])} (×2 con un colpo critico), subiti a fine turno del bersaglio: non fanno parte del totale di questo tiro`,
            source: feat, sourceIt: featIt,
            // The roll of its own on the Strike (PersistentStrikeButtons): rolled once and multiplied on a critical hit, like normal damage
            persistentRoll: { base: dice, multiplies: true, damageType: type, criticalOnly: false, nonCriticalOnly: false },
        };
    };
    if (weapon.id === 'stance-fire-talon' && stances.has('stance:rain-of-embers-stance') && hasFeatNamed(character, 'Blazing Talon Surge')) {
        out.push(persistentDamageReminder('monk-blazing-talon-surge', 'Blazing Talon Surge', "Impeto dell'Artiglio Ardente", '1d4', 'fire'));
    }
    if (weapon.id === 'stance-flooded-river' && stances.has('stance:flood-stance') && hasFeatNamed(character, "Culvert's Collapse")) {
        out.push(persistentDamageReminder('monk-culverts-collapse', "Culvert's Collapse", 'Crollo del Canale', '1d8', 'bleed'));
    }
    // Dragon Roar: +4 circumstance to the damage of the first attack that hits a creature frightened by the roar
    if (stances.has('stance:dragon-stance') && hasFeatNamed(character, 'Dragon Roar')) {
        out.push({
            id: 'monk-dragon-roar', name: 'Dragon Roar', bonus: 4, bonusType: 'circumstance', selectors: ['damage'], conditions: [],
            source: 'Dragon Roar', sourceIt: 'Ruggito del Drago',
        });
    }
    // Wolf Drag: the wolf jaw Strike gains fatal d12 (the trait comes from the Wolf Drag toggle: strikeTraitToggles.ts, and the critical hit uses it)
    // and knocks the target prone on a hit (reminder), both only while the toggle is on
    if (weapon.id === 'stance-wolf-jaw' && stances.has('stance:wolf-stance') && stances.has('wolf-drag') && hasFeatNamed(character, 'Wolf Drag')) {
        out.push({
            id: 'monk-wolf-drag', name: 'Wolf Drag', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
            degreeNote: 'On a hit the target is knocked prone (the jaw has fatal d12 for this Strike: on a critical hit its dice become d12 and one more is added)',
            degreeNoteIt: 'Se colpisce il bersaglio cade Prono (le fauci hanno fatale d12 per questo Colpo: sul critico i dadi diventano d12 e se ne aggiunge uno)',
            source: 'Wolf Drag', sourceIt: 'Trascinamento del Lupo',
        });
    }
    return out;
}
