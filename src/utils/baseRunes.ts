import type { ArmorRunes, EquippedItem, StrikingRune, WeaponRunes } from '../types';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';

/**
 * Runes built into SPECIFIC items (Blood Red Bludgeon +1 striking, Callooh Callay +3 major striking vorpal, Percher's Jacket +1,
 * Aerekostes...). Foundry stores them in `system.runes`; the loader exposes them as `baseRunes` on weapons and armor.
 *
 * They are materialized once on the inventory entry (`entry.runes`, where every attack/AC/name reader already looks), merged with
 * whatever the player already etched (max of the fundamental runes, union of the property runes: never doubled). `baseRunesApplied`
 * marks the entry as merged, so a later manual change in the options modal is honoured and not overwritten.
 * Weapon-type gear (Handwraps of Mighty Blows) also comes from the Weapons panel. Older entries from that panel could have
 * no runes or an empty object after saving just a name. Keep explicit choices, including zero, and seed only missing sets.
 *
 * Shields too: a specific shield's built-in reinforcing rune (Dragon Shield, Energized Shield, Sun Slayer...) goes on `entry.runes.reinforcingRune`
 * (max with what the player etched), where DefensePanel / defenseEquip already read it for Hardness and HP.
 */

type WeaponBase = NonNullable<ReturnType<typeof getWeapons>[number]['baseRunes']>;
type ArmorBase = NonNullable<ReturnType<typeof getArmor>[number]['baseRunes']>;
type ShieldBase = NonNullable<ReturnType<typeof getShields>[number]['baseRunes']>;

const STRIKING_ORDER: StrikingRune[] = ['striking', 'greaterStriking', 'majorStriking', 'mythicStriking'];

let weaponBases: Map<string, WeaponBase> | null = null;
const gearBases = new Map<string, WeaponBase>();
let armorBases: Map<string, ArmorBase> | null = null;
let shieldBases: Map<string, ShieldBase> | null = null;

function weaponBaseMap(): Map<string, WeaponBase> {
    if (!weaponBases) {
        for (const gear of getGear()) if (gear.baseRunes) gearBases.set(gear.id, gear.baseRunes);
        weaponBases = new Map();
        for (const w of getWeapons()) if (w.baseRunes && !gearBases.has(w.id)) weaponBases.set(w.id, w.baseRunes);
    }
    return weaponBases;
}

function armorBaseMap(): Map<string, ArmorBase> {
    if (!armorBases) {
        armorBases = new Map();
        for (const a of getArmor()) if (a.baseRunes) armorBases.set(a.id, a.baseRunes);
    }
    return armorBases;
}

function shieldBaseMap(): Map<string, ShieldBase> {
    if (!shieldBases) {
        shieldBases = new Map();
        for (const s of getShields()) if (s.baseRunes) shieldBases.set(s.id, s.baseRunes);
    }
    return shieldBases;
}

export function getShieldBaseRunes(id: string): ShieldBase | undefined {
    return shieldBaseMap().get(id);
}

/** Runa rinforzante effettiva: quella dell'entry; per uno scudo specifico senza entry (o con entry non ancora fusa) conta quella incorporata. */
export function getEffectiveReinforcingRune(shieldId: string, entry: EquippedItem | null | undefined): number {
    const own = (entry?.runes as { reinforcingRune?: number } | undefined)?.reinforcingRune ?? 0;
    if (entry?.baseRunesApplied) return own;
    return Math.max(own, getShieldBaseRunes(shieldId)?.reinforcingRune ?? 0);
}

export function getWeaponBaseRunes(id: string): WeaponBase | undefined {
    return weaponBaseMap().get(id);
}

export function getArmorBaseRunes(id: string): ArmorBase | undefined {
    return armorBaseMap().get(id);
}

const strikingRank = (r: StrikingRune | undefined): number => (r ? STRIKING_ORDER.indexOf(r) + 1 : 0);

function mergeProperty(base: string[] | undefined, own: string[] | undefined): string[] | undefined {
    const merged = [...(base ?? [])];
    for (const id of own ?? []) if (!merged.includes(id)) merged.push(id);
    return merged.length > 0 ? merged : undefined;
}

function mergeWeaponRunes(base: WeaponBase, own: WeaponRunes | undefined): WeaponRunes {
    const potencyRune = Math.max(base.potencyRune ?? 0, own?.potencyRune ?? 0);
    const striking = Math.max(strikingRank(base.strikingRune), strikingRank(own?.strikingRune));
    const propertyRunes = mergeProperty(base.propertyRunes, own?.propertyRunes);
    return {
        ...(own ?? {}),
        ...(potencyRune ? { potencyRune } : {}),
        ...(striking ? { strikingRune: STRIKING_ORDER[striking - 1] } : {}),
        ...(propertyRunes ? { propertyRunes } : {}),
    };
}

function mergeArmorRunes(base: ArmorBase, own: ArmorRunes | undefined): ArmorRunes {
    const potencyRune = Math.max(base.potencyRune ?? 0, own?.potencyRune ?? 0);
    const resilient = Math.max(base.resilientRune ?? 0, own?.resilientRune ?? 0);
    const propertyRunes = mergeProperty(base.propertyRunes, own?.propertyRunes);
    return {
        ...(own ?? {}),
        ...(potencyRune ? { potencyRune } : {}),
        ...(resilient ? { resilientRune: resilient as ArmorRunes['resilientRune'] } : {}),
        ...(propertyRunes ? { propertyRunes } : {}),
    };
}

/** The entry with its item's built-in runes merged in, once. Plain items, flagged entries and homebrew items come back unchanged (same object). */
export function withBaseRunes(item: EquippedItem): EquippedItem {
    if (item.baseRunesApplied || item.custom) return item;
    const weapon = weaponBaseMap().get(item.id);
    if (weapon) return { ...item, runes: mergeWeaponRunes(weapon, item.runes as WeaponRunes | undefined), baseRunesApplied: true };
    const gear = gearBases.get(item.id);
    if (gear) {
        const runes = item.runes && Object.keys(item.runes).length ? item.runes : { ...gear };
        return { ...item, runes, baseRunesApplied: true };
    }
    const armor = armorBaseMap().get(item.id);
    if (armor) return { ...item, runes: mergeArmorRunes(armor, item.runes as ArmorRunes | undefined), baseRunesApplied: true };
    const shield = shieldBaseMap().get(item.id);
    if (shield) {
        const own = item.runes as { reinforcingRune?: number } | undefined;
        const reinforcingRune = Math.max(shield.reinforcingRune, own?.reinforcingRune ?? 0);
        return { ...item, runes: { ...(own ?? {}), reinforcingRune } as EquippedItem['runes'], baseRunesApplied: true };
    }
    return item;
}

/** `withBaseRunes` over an inventory; the same array when nothing changes. */
export function applyBaseRunesToEquipment(equipment: EquippedItem[] | undefined): EquippedItem[] | undefined {
    if (!equipment || equipment.length === 0) return equipment;
    let changed = false;
    const next = equipment.map(item => {
        const updated = withBaseRunes(item);
        if (updated !== item) changed = true;
        return updated;
    });
    return changed ? next : equipment;
}

/**
 * An alchemical bomb (weapon group bomb). Player Core / GM Core: «As consumables, bombs can't have runes etched onto them, have talismans attached
 * to them, or benefit from runes granted in other ways (such as from spells or from items that replicate runes from other items)»: whatever rune is
 * stored on the entry (builder mode keeps it), it has no effect, striking included, also for a bomb with one damage die (Alchemist's Fire, Lesser).
 * The automatic bonus progression's Devastating Attacks is not a rune («your weapon and unarmed Strikes deal two damage dice instead of one») and
 * Foundry gives it to any weapon with one die, bombs too: it still applies (see `getStrikingGrade`).
 */
export function isBombWeapon(weapon: { group?: string | null }): boolean {
    return String(weapon.group ?? '').toLowerCase() === 'bomb';
}

/**
 * The runes a Strike really has: none for a bomb (potency, striking and property runes alike), whatever is saved on its entry or given by a rule
 * («or benefit from runes granted in other ways»). The saved runes stay on the entry. Any other weapon gets its runes back untouched.
 */
export function withoutBombRunes<T extends { potencyRune?: number; strikingRune?: string; propertyRunes?: string[] } | undefined>(weapon: { group?: string | null }, runes: T): T {
    return runes && isBombWeapon(weapon) ? ({} as T) : runes;
}

/** A weapon is magical by its runes (a rune on the weapon makes it magical); a bomb has none, so never by them. */
export function isMagicalByRunes(weapon: { group?: string | null }, runes: WeaponRunes | undefined): boolean {
    const real = withoutBombRunes(weapon, runes);
    return !!(real && ((real.potencyRune ?? 0) > 0 || real.strikingRune || (real.propertyRunes?.length ?? 0) > 0));
}

/** Weapon runes the player etched ON TOP of the item's built-in ones (what an item name and a sale price must show/charge). */
export function weaponRunesBeyondBase(id: string, runes: WeaponRunes | undefined): WeaponRunes | undefined {
    const base = weaponBaseMap().get(id);
    if (!base || !runes) return runes;
    const extra: WeaponRunes = {};
    if ((runes.potencyRune ?? 0) > (base.potencyRune ?? 0)) extra.potencyRune = runes.potencyRune;
    if (strikingRank(runes.strikingRune) > strikingRank(base.strikingRune)) extra.strikingRune = runes.strikingRune;
    const props = (runes.propertyRunes ?? []).filter(p => !(base.propertyRunes ?? []).includes(p));
    if (props.length > 0) extra.propertyRunes = props;
    return Object.keys(extra).length > 0 ? extra : undefined;
}

/** Shield runes the player etched ON TOP of the shield's built-in reinforcing rune (a Dragon Shield with its own +3 stays "Dragon Shield"). */
export function shieldRunesBeyondBase<T extends { reinforcingRune?: number } | undefined>(id: string, runes: T): T {
    const base = shieldBaseMap().get(id);
    if (!base || !runes) return runes;
    const { reinforcingRune, ...rest } = runes as { reinforcingRune?: number };
    return ((reinforcingRune ?? 0) > base.reinforcingRune ? { ...rest, reinforcingRune } : rest) as T;
}

/** Armor runes the player etched ON TOP of the item's built-in ones. */
export function armorRunesBeyondBase(id: string, runes: ArmorRunes | undefined): ArmorRunes | undefined {
    const base = armorBaseMap().get(id);
    if (!base || !runes) return runes;
    const extra: ArmorRunes = {};
    if ((runes.potencyRune ?? 0) > (base.potencyRune ?? 0)) extra.potencyRune = runes.potencyRune;
    if ((runes.resilientRune ?? 0) > (base.resilientRune ?? 0)) extra.resilientRune = runes.resilientRune;
    const props = (runes.propertyRunes ?? []).filter(p => !(base.propertyRunes ?? []).includes(p));
    if (props.length > 0) extra.propertyRunes = props;
    return Object.keys(extra).length > 0 ? extra : undefined;
}
