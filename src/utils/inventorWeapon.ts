/**
 * Inventor weapon innovation model.
 *
 * The innovation is one inventory weapon flagged `EquippedItem.innovation === 'weapon'`: a level 0 simple, martial
 * (or advanced with Advanced Design) weapon. The weapon modifications the character took (initial / breakthrough /
 * revolutionary, `character.inventorModifications`) alter its traits, damage die and range through their Foundry
 * ItemAlteration rules; `applyWeaponInnovation` returns the weapon as the Strike uses it.
 */
import type { Character, EquippedItem } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { getWeapons } from '../data/pf2e-loader';
import { getInventorInnovation } from './inventorInnovation';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { itemKey } from './equipmentInstance';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;

export interface InventorWeaponChoices {
    /** Complex Simplicity: two of razing / versatile-b / versatile-p / versatile-s */
    complexSimplicity?: string[];
    /** Deadly Strike: deadly-d8 / deadly-d10 / deadly-d12 */
    deadlyStrike?: string;
    /** Offensive Boost damage type (cold, fire, electricity, bludgeoning, slashing, piercing, acid) */
    offensiveBoost?: string;
    /**
     * Armor innovation, Offensive Boost: the one melee weapon (besides unarmed Strikes) chosen at daily preparations, as the key of its
     * inventory entry (`itemKey`: the instanceId). Older sheets saved its NAME: migrated at recalculation (`migrateArmorBoostWeaponChoice`)
     */
    armorBoostWeapon?: string;
    /** Boost Modulation: the two additional boost types (the active one is `offensiveBoost`) */
    boostModulation?: string[];
    /** Boost Modulation: the boost currently active (one of the selectable types); defaults to `offensiveBoost` */
    activeBoost?: string;
    /** Manual table toggles: nonlethal-modular-head, nonlethal-pacification-tools, innovation-collapsed */
    toggles?: Record<string, boolean>;
}

export const WEAPON_TOGGLES = ['nonlethal-modular-head', 'nonlethal-pacification-tools', 'innovation-collapsed'] as const;

/** Evaluates a (simple) ItemAlteration predicate against the weapon as altered so far and the manual toggles. */
function predicateHolds(predicate: unknown[] | undefined, traits: string[], bulk: number, toggles: Record<string, boolean>): boolean {
    if (!predicate?.length) return true;
    return predicate.every(p => {
        if (typeof p !== 'string') return false;
        if (p.startsWith('item:trait:')) return traits.includes(p.slice('item:trait:'.length));
        if (p === 'item:bulk:light') return bulk > 0 && bulk < 1;
        return !!toggles[p];
    });
}

export const COMPLEX_SIMPLICITY_TRAITS = ['razing', 'versatile-b', 'versatile-p', 'versatile-s'] as const;
export const DEADLY_STRIKE_TRAITS = ['deadly-d8', 'deadly-d10', 'deadly-d12'] as const;
export const OFFENSIVE_BOOST_TYPES = ['cold', 'fire', 'electricity', 'bludgeoning', 'slashing', 'piercing', 'acid'] as const;

const DICE_FACES = [4, 6, 8, 10, 12];

interface AlterationRule {
    key?: string;
    property?: string;
    mode?: string;
    value?: unknown;
    predicate?: unknown[];
}

/**
 * Modifications taken at a slot the character level has reached. Also reached from recalculateCharacter (armor Speed penalty:
 * recalcMovementSenses -> inventorArmor). The level-8 slot (Manifold Modifications) reads `getEffectiveFeats` on purpose:
 * `m.level <= character.level` is the level of the MODIFICATION slot, the feat entry's own level is a different check
 * (builder invariant: a feat entry above the current level stays in `feats` but gives nothing, so lowering the level drops
 * the second initial modification and raising it back restores it). Test on the recalculation path: inventorArmor.test.ts.
 */
export function getActiveWeaponModifications(character: Character): string[] {
    return (character.inventorModifications || []).filter(m => m.level <= character.level && (m.level !== 8 || hasEffectiveFeat(character, 'manifold-modifications'))).map(m => m.name);
}

export function isWeaponInnovation(character: Character): boolean {
    return getInventorInnovation(character)?.id === 'weapon';
}

/** The class feature's own option (its RollOption in the data): «you can choose to change the additional damage from Overdrive to fire damage» */
export const OVERDRIVE_FIRE_TOGGLE = 'overdrive-fire-damage';

/** The panel offers the choice with a Weapon Innovation and an Overdrive outcome on (success or critical success: there is extra damage to change) */
export function offersOverdriveFire(character: Character, toggles: ReadonlySet<string>): boolean {
    return isWeaponInnovation(character) && (toggles.has('self:effect:overdrive-success') || toggles.has('self:effect:overdrive-critical-success'));
}

export function getInnovationWeaponItem(character: Character): EquippedItem | undefined {
    return (character.equipment || []).find(e => e.innovation === 'weapon');
}

/** Base weapons the player may pick: level 0, simple / martial (advanced with Advanced Design), not consumable, common. */
export function getInnovationWeaponOptions(character: Character): LoadedWeapon[] {
    const advanced = getActiveWeaponModifications(character).includes('Advanced Design');
    return getWeapons()
        .filter(w => w.level === 0 && (w.rarity || 'common') === 'common' && !w.traits.includes('consumable')
            && (w.category === 'simple' || w.category === 'martial' || (advanced && w.category === 'advanced')))
        .sort((a, b) => a.name.localeCompare(b.name));
}

function stepDie(damage: string, steps: number): string {
    const m = damage.match(/^(\d+)d(\d+)$/);
    if (!m) return damage;
    const i = DICE_FACES.indexOf(Number(m[2]));
    if (i < 0) return damage;
    return `${m[1]}d${DICE_FACES[Math.min(DICE_FACES.length - 1, i + steps)]}`;
}

function addTrait(traits: string[], trait: unknown): void {
    if (typeof trait !== 'string' || !trait || trait.includes('{') || traits.includes(trait)) return;
    traits.push(trait);
}

/** Deadly Strike: deadly d8 when there is none; an existing deadly die is replaced by the chosen larger one. */
function deadlyUpgrade(traits: string[], chosen: string | undefined): void {
    if (!chosen) return;
    const idx = traits.findIndex(t => /^deadly-d\d+$/.test(t));
    if (idx >= 0) traits.splice(idx, 1);
    addTrait(traits, chosen);
}

/**
 * The trait one rule of a weapon modification adds (rules of other kinds, and traits that depend on the player's choice, add nothing).
 * Also the construct's Advanced Weaponry uses it, on an unarmed attack.
 */
export function addAlterationTrait(traits: string[], rule: AlterationRule, bulk: number, toggles: Record<string, boolean>): void {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'traits' || !predicateHolds(rule.predicate, traits, bulk, toggles)) return;
    // Complex Simplicity / Deadly Strike take their traits from the player's choices
    if (typeof rule.value === 'string' && rule.value.includes('{')) return;
    addTrait(traits, rule.value);
}

/** The traits a weapon modification adds to an attack that has `traits` (mutates and returns it) */
export function addModificationTraits(name: string, traits: string[], toggles: Record<string, boolean> = {}): string[] {
    for (const rule of (getClassFeatureByName(name)?.rules || []) as unknown as AlterationRule[]) addAlterationTrait(traits, rule, 0, toggles);
    return traits;
}

/** The weapon as the Strike uses it once the weapon modifications are applied. */
export function applyWeaponInnovation(character: Character, weapon: LoadedWeapon): LoadedWeapon {
    const choices = character.inventorWeaponChoices || {};
    const mods = getActiveWeaponModifications(character);
    const out: LoadedWeapon = { ...weapon, traits: [...weapon.traits], rarity: 'unique', innovation: true };
    if (mods.includes('Advanced Design') && out.category === 'advanced') out.category = 'martial';

    let dieSteps = 0;
    for (const name of mods) {
        const rules = (getClassFeatureByName(name)?.rules || []) as unknown as AlterationRule[];
        for (const rule of rules) {
            if (rule.key !== 'ItemAlteration') continue;
            if (rule.property === 'damage-dice-faces') { dieSteps += 1; continue; }
            if (rule.property === 'range-increment' && typeof rule.value === 'number' && out.range != null) {
                out.range += rule.value;
                continue;
            }
            addAlterationTrait(out.traits, rule, Number(weapon.bulk) || 0, choices.toggles || {});
        }
        if (name === 'Complex Simplicity') (choices.complexSimplicity || []).forEach(t => addTrait(out.traits, t));
        if (name === 'Deadly Strike') deadlyUpgrade(out.traits, choices.deadlyStrike);
    }
    out.damage = stepDie(out.damage, dieSteps);

    // Manifold Alloy: the weapon is cold iron and silver
    if (mods.includes('Manifold Alloy')) out.innovationMaterials = ['cold-iron', 'silver'];

    // Omnirange Stabilizers (ranged only): drop volley, otherwise +50 ft or the weapon's own range increment if larger
    if (mods.includes('Omnirange Stabilizers') && out.range != null && out.range > 0) {
        if (out.traits.some(t => t === 'volley' || t.startsWith('volley-'))) out.traits = out.traits.filter(t => t !== 'volley' && !t.startsWith('volley-'));
        else out.range += Math.max(50, weapon.range || 0);
    }

    // Dynamic Weighting: two-hand die follows the (possibly raised) damage die
    if (mods.includes('Dynamic Weighting')) {
        const faces = Number(out.damage.match(/d(\d+)/)?.[1]);
        const idx = DICE_FACES.indexOf(faces);
        const twoHand = idx >= 0 && idx < DICE_FACES.length - 1 ? `two-hand-d${DICE_FACES[idx + 1]}` : undefined;
        out.traits = out.traits.filter(t => !t.startsWith('two-hand-d'));
        if (twoHand) addTrait(out.traits, twoHand);
    }
    return out;
}

/** Offensive Boost: 1d6 extra damage on the innovation weapon, typed by the player's choice. */
export function getOffensiveBoostDice(character: Character): { dice: string; damageType: string } | undefined {
    if (character.level < 9) return undefined;
    const choices = character.inventorWeaponChoices;
    const selectable = getSelectableBoostTypes(character);
    const type = choices?.activeBoost && selectable.includes(choices.activeBoost) ? choices.activeBoost : choices?.offensiveBoost;
    if (!type) return undefined;
    return { dice: '1d6', damageType: type };
}

/** The catalog weapon of an inventory entry when it is a melee one: the only kind the armor innovation's boost can reach */
function meleeWeaponOf(entry: EquippedItem): LoadedWeapon | undefined {
    const weapon = getWeapons().find(w => w.id === entry.id);
    return weapon && !(weapon.range && weapon.range > 0) ? weapon : undefined;
}

/**
 * The entry a NAME saved by an older sheet points at: a melee weapon whose stored (or hand-given) name is that one, or whose catalog name
 * is (English or Italian: the old sheet matched the catalog name of the Strike). With several: a wielded one first (it is the one the
 * old sheet could boost), then the exact stored name, then the order in the inventory.
 */
function findArmorBoostEntryByName(entries: EquippedItem[], name: string): EquippedItem | undefined {
    const found = entries.flatMap(entry => {
        const weapon = meleeWeaponOf(entry);
        if (!weapon) return [];
        const exact = entry.name === name || (entry.customization as { customName?: string } | undefined)?.customName === name;
        return exact || weapon.name === name || weapon.nameIt === name ? [{ entry, rank: (entry.wielded ? 0 : 2) + (exact ? 0 : 1) }] : [];
    });
    return found.sort((a, b) => a.rank - b.rank)[0]?.entry;
}

/**
 * The inventory entry of the weapon chosen for the armor innovation's Offensive Boost: the ONE reader of the pick (Strike, the line of
 * Distracting Explosion, the dropdown). Undefined with no pick, or when the object is gone (the pick stays saved and does nothing).
 */
export function getArmorBoostWeaponEntry(character: Character): EquippedItem | undefined {
    const chosen = character.inventorWeaponChoices?.armorBoostWeapon;
    if (!chosen) return undefined;
    const owned = (character.equipment ?? []).filter(e => !e.grantedInactive);
    return owned.find(e => itemKey(e) === chosen) ?? findArmorBoostEntryByName(owned, chosen);
}

/**
 * A pick saved as a NAME becomes the instanceId of the entry it points at. With no such entry it stays as it is (no choice is ever
 * deleted). Idempotent: an instanceId finds its own entry and nothing changes.
 */
export function migrateArmorBoostWeaponChoice(character: Character): Character {
    const chosen = character.inventorWeaponChoices?.armorBoostWeapon;
    if (!chosen) return character;
    const entry = getArmorBoostWeaponEntry(character);
    if (!entry?.instanceId || entry.instanceId === chosen) return character;
    return { ...character, inventorWeaponChoices: { ...character.inventorWeaponChoices, armorBoostWeapon: entry.instanceId } };
}

/** The entries the dropdown of that weapon offers: the wielded melee weapons, plus the chosen one even when it is not in hand */
export function getArmorBoostWeaponOptions(character: Character): EquippedItem[] {
    const chosen = getArmorBoostWeaponEntry(character);
    const options = (character.equipment ?? []).filter(e => e.wielded && !e.grantedInactive && !!meleeWeaponOf(e));
    return chosen && !options.includes(chosen) ? [...options, chosen] : options;
}

/**
 * Armor innovation: Offensive Boost applies to melee unarmed Strikes and to one melee weapon chosen during daily
 * preparations. A weapon's Strike is that one when it was built from the chosen inventory entry (`instanceId`; the id for an
 * entry without one).
 */
export function armorBoostApplies(character: Character, weapon: { id?: string; instanceId?: string; category?: string; range: number | null }): boolean {
    if (getInventorInnovation(character)?.id !== 'armor') return false;
    if (weapon.range !== null && weapon.range !== undefined && weapon.range > 0) return false;
    if ((weapon.category || '').toLowerCase() === 'unarmed') return true;
    const entry = getArmorBoostWeaponEntry(character);
    return !!entry && (weapon.instanceId ?? weapon.id) === itemKey(entry);
}

/** Inventor Weapon Expertise (level 5): critical specialization effect with the weapon innovation. */
export function hasInnovationCritSpec(character: Character, weapon: { innovation?: boolean }): boolean {
    return !!weapon.innovation && isWeaponInnovation(character) && (character.level || 1) >= 5;
}

/** Boost types the player may switch between: the base one plus the two of Boost Modulation (level 12 feat). */
export function getSelectableBoostTypes(character: Character): string[] {
    const choices = character.inventorWeaponChoices;
    const hasModulation = hasEffectiveFeat(character, 'boost-modulation');
    const extra = hasModulation ? (choices?.boostModulation || []) : [];
    return [...new Set([...(choices?.offensiveBoost ? [choices.offensiveBoost] : []), ...extra])];
}

/** Persistent Boost (level 16 feat): the boosted damage also deals 1d8 persistent damage of the boost type. */
export function getPersistentBoost(character: Character): { dice: string; damageType: string } | undefined {
    const boost = getOffensiveBoostDice(character);
    if (!boost || !hasEffectiveFeat(character, 'persistent-boost')) return undefined;
    return { dice: '1d8', damageType: boost.damageType };
}

/** Megaton Strike (level 4 feat): extra weapon dice, 1 / 2 (level 10) / 3 (level 18); one more with the unstable function. */
export function getMegatonStrikeDice(character: Character, damage: string, unstable: boolean): string | undefined {
    if (!hasEffectiveFeat(character, 'megaton-strike')) return undefined;
    const faces = damage.match(/d(\d+)/)?.[1];
    if (!faces) return undefined;
    const n = (character.level >= 18 ? 3 : character.level >= 10 ? 2 : 1) + (unstable ? 1 : 0);
    return `${n}d${faces}`;
}


/**
 * Weapons that benefit from the Offensive Boost, for Distracting Explosion (a melee Strike with a boosted weapon or
 * unarmed attack): the weapon innovation, or with an armor innovation the unarmed Strikes and the chosen weapon.
 * The inventory entries (the caller names them): the Strike itself is made from the Weapons tab.
 */
export function getBoostedMeleeStrikeEntries(character: Character): { unarmed: boolean; weapons: EquippedItem[] } {
    if (character.level < 9 || !getOffensiveBoostDice(character)) return { unarmed: false, weapons: [] };
    const kind = getInventorInnovation(character)?.id;
    if (kind === 'weapon') {
        const w = getInnovationWeaponItem(character);
        return { unarmed: false, weapons: w ? [w] : [] };
    }
    if (kind === 'armor') {
        const entry = getArmorBoostWeaponEntry(character);
        return { unarmed: true, weapons: entry && meleeWeaponOf(entry) ? [entry] : [] };
    }
    return { unarmed: false, weapons: [] };
}
