/**
 * «Arma designata» (lotto D8): a feat designates ONE object of the inventory (its `instanceId`, unique per entry) and its effect
 * (critical specialization, traits, materials of the Strike) holds only for that object: Signature Weapon, Aristocratic Arms,
 * the sword of Tengu Weapon Familiarity.
 *
 *  - The pick is stored as the `instanceId` in the feat entry's `choiceMap` (like any other feat choice); the comparison is ALWAYS by `instanceId`,
 *    the slug of the name lives only in the migration (`migrateDesignatedWeaponPicks`) of the older Signature Weapon picks.
 *  - If the object is removed the pick stays saved and does nothing (`resolveDesignated` answers undefined): the choice shows «nessuna arma designata»
 *    (builder invariant: no choice is ever deleted). Re-adding the same inventory entry would bring it back; a different entry does not.
 *  - `instanceId` is given to every inventory entry by `migrateCharacter` and survives the edits (runes, customization), the JSON export / import and the
 *    cloud merge: those copy the whole entry.
 *
 * Reads the weapon catalog (loader): call it inside functions, never at module level.
 */
import { normalizeStoredFeatChoices, type Character, type CharacterFeat, type EquippedItem } from '../types/character';
import { getFeatById, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';

/** Tengu Weapon Familiarity: the sword practised each day is a daily pick of the feat entry (`choiceMap[TENGU_SWORD_FLAG]` = instanceId); the flag its rules read as `{actor|flags.system.tenguFamiliarSword}` */
export const TENGU_FEAT_SLUG = 'tengu-weapon-familiarity';
export const TENGU_SWORD_FLAG = 'tenguFamiliarSword';

/** `optionsSource` of the feat choices whose value is the `instanceId` of a designated weapon */
export const DESIGNATED_WEAPON_SOURCE = 'designatedWeapon';

/** The slug a name gets in the feat choices (`choiceSlug` of featChoiceParsing, copied here to keep this module free of that one) */
const slugOf = (name: string): string => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The inventory entries that are weapons of the catalog (the Fist, granted Strikes and shields are not designable), with the catalog name */
export function ownedWeaponEntries(character: Pick<Character, 'equipment'>): Array<{ entry: EquippedItem; name: string; weapon: LoadedWeapon }> {
    const weapons = getWeapons();
    const out: Array<{ entry: EquippedItem; name: string; weapon: LoadedWeapon }> = [];
    for (const entry of character.equipment ?? []) {
        if (!entry.instanceId || entry.grantedInactive) continue;
        const weapon = weapons.find(w => w.id === entry.id);
        if (weapon) out.push({ entry, name: weapon.name, weapon });
    }
    return out;
}

/** The `instanceId`s a designation can pick: every weapon of the inventory */
export function designatedWeaponOptions(character: Pick<Character, 'equipment'>): string[] {
    return ownedWeaponEntries(character).map(o => o.entry.instanceId!);
}

/** The inventory entry a saved designation points at: undefined when the pick is empty, a legacy slug, or the object is gone */
export function resolveDesignated(character: Pick<Character, 'equipment'>, value: string | undefined): EquippedItem | undefined {
    if (!value) return undefined;
    return (character.equipment ?? []).find(e => e.instanceId === value);
}

/** The name an option shows: the inventory object's name (the custom one when it has one), or the «no weapon designated» text for a pick whose object is gone */
export function designatedLabel(character: Pick<Character, 'equipment'>, value: string, noneText: string, language: 'en' | 'it' = 'en'): string {
    const entry = resolveDesignated(character, value);
    if (!entry) return value ? noneText : '';
    const weapon = getWeapons().find(w => w.id === entry.id);
    const base = language === 'it' && weapon?.nameIt ? weapon.nameIt : weapon?.name ?? entry.name;
    const custom = (entry.customization as { customName?: string } | undefined)?.customName;
    return custom ? `${custom} (${base})` : base;
}

/**
 * Signature Weapon used to store the SLUG of the weapon's name (`longsword`). The pick becomes the `instanceId` of the first inventory weapon with that slug;
 * without such an object (or when the value is already an instance of the inventory, or already migrated) it stays as it is. Idempotent: a second run
 * finds an `instanceId` and changes nothing. Never deletes a pick.
 */
export function migrateDesignatedWeaponPicks(character: Character, featSlug: string): Character {
    if (!character.feats?.length) return character;
    const owned = ownedWeaponEntries(character);
    if (owned.length === 0) return character;
    let changed = false;
    const feats = character.feats.map((entry: CharacterFeat): CharacterFeat => {
        if (!entry.choiceMap && !entry.choices) return entry;
        if (getFeatById(entry.featId)?.id !== featSlug) return entry;
        // The full inventory snapshot may still hold legacy choices indexed by numeric keys.
        const choices = normalizeStoredFeatChoices(entry.choices);
        // Every stored copy of the pick (the choiceMap key has the flag in it, `choices` is the compact array): the legacy value is a slug of the weapon's name
        const legacy = new Set<string>();
        for (const v of [...Object.values(entry.choiceMap ?? {}), ...(choices ?? [])]) {
            if (v && !resolveDesignated(character, v) && owned.some(o => slugOf(o.name) === v || slugOf(o.entry.name) === v)) legacy.add(v);
        }
        if (legacy.size === 0) return entry;
        const swap = (v: string): string => {
            if (!legacy.has(v)) return v;
            const first = owned.find(o => slugOf(o.name) === v || slugOf(o.entry.name) === v);
            return first ? first.entry.instanceId! : v;
        };
        changed = true;
        return {
            ...entry,
            ...(entry.choiceMap ? { choiceMap: Object.fromEntries(Object.entries(entry.choiceMap).map(([k, v]) => [k, swap(v)])) } : {}),
            ...(choices ? { choices: choices.map(swap) } : {}),
        };
    });
    return changed ? { ...character, feats } : character;
}
