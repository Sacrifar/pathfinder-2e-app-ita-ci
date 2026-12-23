/**
 * Aristocratic Arms (Chelaxian Scion archetype, 4th level): «You have familiarity with either one martial weapon of your choice; two simple or martial weapons of
 * your choice from your house's preferred weapons list; or one advanced weapon of your choice from your house's preferred weapons list... If you're at least an
 * expert in one of the selected weapons, you get the critical specialization effect of that weapon when you get a critical hit with it.»
 *
 * The part of the feature that does NOT need the sheet's rule engine: which inventory objects the picks can be and which ones the feat entry designates, given
 * the house list as a predicate. It lives apart from aristocraticArms.ts (which reads the house from the sheet's roll options, activeRules.ts) so that
 * weaponFamiliarity.ts, which is part of an import cycle with activeRules.ts, can use it without dragging this feature into the cycle.
 *
 * The selection is saved as a designation (designatedItems.ts): two picks (`arms1`, `arms2`) of inventory objects, by instanceId; what the feat gives belongs to
 * the TYPE of the picked weapon (`weaponTypeOf`). Next to the picks the feat entry keeps the catalog weapon of each one (`designatedWeapons`, written at every
 * recalculation while the copy is there), so the type stays when the copy is sold or removed. What the picks can be:
 *   - first pick: any martial weapon (it needs no list), or a weapon of the house list (simple, martial or advanced);
 *   - second pick: only when the first is a simple or martial weapon of the house list, and itself a simple or martial weapon of the list.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { evaluateWeaponPredicate, type PredicateWeapon } from './weaponPredicateFilter';
import { ownedWeaponEntries, resolveDesignated } from './designatedItems';

export const ARISTOCRATIC_ARMS_SLUG = 'aristocratic-arms';
export const ARMS_FLAGS = ['arms1', 'arms2'] as const;

const lightWeapon = (w: LoadedWeapon): PredicateWeapon => ({
    name: w.name, group: w.group, category: w.category, baseItem: w.baseItem, traits: w.traits ?? [], range: w.range ?? null, hands: w.hands,
});

/**
 * The list of the character's house as a predicate on the weapon (`item:trait:disarm`, `item:group:sword`...), or undefined without a house. `atomPasses` decides
 * the house atom (`chelaxian-noble-house:<house>`, a roll option of the sheet) of each of the feat's `MartialProficiency` rules.
 */
export function houseListFromRules(atomPasses: (atom: string) => boolean): unknown[] | undefined {
    const feat = getFeatById(ARISTOCRATIC_ARMS_SLUG);
    if (!feat || !Array.isArray(feat.rules)) return undefined;
    for (const rule of feat.rules as Array<Record<string, unknown>>) {
        if (rule.key !== 'MartialProficiency' || !Array.isArray(rule.definition)) continue;
        const atoms = (Array.isArray(rule.predicate) ? rule.predicate : []) as unknown[];
        const house = atoms.find((a): a is string => typeof a === 'string' && a.startsWith('chelaxian-noble-house:'));
        if (house && atomPasses(house)) return rule.definition as unknown[];
    }
    return undefined;
}

/** The inventory weapons with their catalog data, for the picks */
function ownedWeapons(character: Character): Array<{ instanceId: string; weapon: LoadedWeapon }> {
    const catalog = getWeapons();
    return ownedWeaponEntries(character).flatMap(o => {
        const weapon = catalog.find(w => w.id === o.entry.id);
        return weapon ? [{ instanceId: o.entry.instanceId!, weapon }] : [];
    });
}

const inList = (list: unknown[] | undefined, weapon: LoadedWeapon): boolean => !!list && evaluateWeaponPredicate(list, lightWeapon(weapon)) === 'pass';
const category = (w: LoadedWeapon): string => String(w.category ?? '').toLowerCase();

const validFirst = (list: unknown[] | undefined, w: LoadedWeapon): boolean => category(w) === 'martial' || inList(list, w);
/** The first pick opens a second one only as a simple / martial weapon of the list */
const opensSecond = (list: unknown[] | undefined, w: LoadedWeapon): boolean => inList(list, w) && category(w) !== 'advanced';
/** «two weapons» are two TYPES, both simple or martial weapons of the list */
const validSecond = (list: unknown[] | undefined, w: LoadedWeapon, first: LoadedWeapon): boolean =>
    weaponTypeOf(w) !== weaponTypeOf(first) && inList(list, w) && category(w) !== 'advanced' && category(w) !== 'unarmed';

/** The weapon of a saved pick: the inventory entry's, and with that copy gone the one the feat entry remembered */
function pickedWeapon(owned: ReturnType<typeof ownedWeapons>, entry: Pick<CharacterFeat, 'designatedWeapons'> | undefined, pick: string): LoadedWeapon | undefined {
    const remembered = entry?.designatedWeapons?.[pick];
    return owned.find(o => o.instanceId === pick)?.weapon ?? (remembered ? getWeapons().find(w => w.id === remembered) : undefined);
}

/**
 * The instanceIds the pick `slot` (0 = first, 1 = second) can take, given the house list and the first pick already made (`entry`: the feat entry, for a first
 * pick whose copy is gone)
 */
export function aristocraticArmsOptionsFor(character: Character, list: unknown[] | undefined, slot: 0 | 1, firstPick?: string, entry?: Pick<CharacterFeat, 'designatedWeapons'>): string[] {
    const owned = ownedWeapons(character);
    if (slot === 0) {
        return owned.filter(o => validFirst(list, o.weapon)).map(o => o.instanceId);
    }
    const first = firstPick ? pickedWeapon(owned, entry ?? rememberedBy(character, firstPick), firstPick) : undefined;
    if (!first || !opensSecond(list, first)) return [];
    return owned.filter(o => validSecond(list, o.weapon, first)).map(o => o.instanceId);
}

/** The feat entry that remembers the weapon of a pick (the choice menus pass the picked value, not the entry) */
// feats-grezzo: cerca l'arma salvata di una scelta, non il possesso del talento
const rememberedBy = (character: Pick<Character, 'feats'>, pick: string): CharacterFeat | undefined => character.feats?.find(f => f.designatedWeapons?.[pick]);

/** The pick saved for a flag of the feat entry: `choiceMap` (bare or prefixed key), else the positional `choices` */
function savedPick(entry: Pick<CharacterFeat, 'choiceMap' | 'choices'>, index: 0 | 1): string | undefined {
    const flag = ARMS_FLAGS[index];
    const map = entry.choiceMap ?? {};
    const key = flag in map ? flag : Object.keys(map).find(k => new RegExp(`(^|_)${flag}(_\\d+)?$`).test(k));
    return (key ? map[key] : undefined) || entry.choices?.[index] || undefined;
}

/** The picks the rules allow, with their weapon: a pick whose copy is gone still counts when its weapon is remembered */
function validPicks(character: Character, list: unknown[] | undefined, entry: Pick<CharacterFeat, 'choiceMap' | 'choices' | 'designatedWeapons'>): Array<{ instanceId: string; weapon: LoadedWeapon }> {
    const owned = ownedWeapons(character);
    const read = (index: 0 | 1) => {
        const pick = savedPick(entry, index);
        const weapon = pick ? pickedWeapon(owned, entry, pick) : undefined;
        return weapon ? { instanceId: pick!, weapon } : undefined;
    };
    const first = read(0);
    if (!first || !validFirst(list, first.weapon)) return [];
    const second = read(1);
    return second && opensSecond(list, first.weapon) && validSecond(list, second.weapon, first.weapon) ? [first, second] : [first];
}

/**
 * Writes on every Aristocratic Arms entry the weapon of each saved pick whose copy is in the inventory, keeps the one already written for a copy that is gone, and
 * drops those of picks no longer saved. Runs at every recalculation (featChoiceMigration.ts), so an older sheet gets it from the copy it still has. Idempotent
 */
export function rememberAristocraticArmsWeapons(character: Character): Character {
    // feats-grezzo: scrive il dato salvato su ogni voce, anche sopra il livello (invariante del builder)
    if (!character.feats?.length) return character;
    const owned = ownedWeaponEntries(character);
    let changed = false;
    // feats-grezzo: come sopra, tutte le voci
    const feats = character.feats.map((entry): CharacterFeat => {
        if (!entry.choiceMap && !entry.choices) return entry;
        if (getFeatById(entry.featId)?.id !== ARISTOCRATIC_ARMS_SLUG) return entry;
        const memory: Record<string, string> = {};
        for (const index of [0, 1] as const) {
            const pick = savedPick(entry, index);
            const weaponId = pick ? owned.find(o => o.entry.instanceId === pick)?.entry.id ?? entry.designatedWeapons?.[pick] : undefined;
            if (weaponId) memory[pick!] = weaponId;
        }
        const before = entry.designatedWeapons ?? {};
        if (Object.keys(memory).length === Object.keys(before).length && Object.entries(memory).every(([k, v]) => before[k] === v)) return entry;
        changed = true;
        const { designatedWeapons: _old, ...rest } = entry;
        return Object.keys(memory).length ? { ...rest, designatedWeapons: memory } : rest;
    });
    return changed ? { ...character, feats } : character;
}

/**
 * The name of the type a pick of THIS feat entry gives, for a pick whose copy is gone: the standard weapon of the base item, else the remembered weapon itself.
 * Undefined for an entry that remembers nothing (a feat that designates an object, as Signature Weapon, even on the same copy)
 */
export function rememberedTypeName(entry: Pick<CharacterFeat, 'designatedWeapons'>, pick: string, language: 'en' | 'it'): string | undefined {
    const weaponId = entry.designatedWeapons?.[pick];
    const weapon = weaponId ? getWeapons().find(w => w.id === weaponId) : undefined;
    if (!weapon) return undefined;
    const type = weaponTypeOf(weapon);
    const standard = getWeapons().find(w => nameSlug(w.name) === type) ?? weapon;
    return (language === 'it' && standard.nameIt) || standard.name;
}

const nameSlug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The TYPE of a weapon, what Aristocratic Arms selects («familiarity with either one martial weapon of your choice»): its base item (a specific weapon shares the
 * base of its standard weapon). A weapon given without it (a reader of the catalog) takes the one of the catalog weapon of its name, else the slug of the name
 */
export function weaponTypeOf(weapon: { name: string; baseItem?: string | null }): string {
    return (weapon.baseItem || getWeapons().find(w => w.name === weapon.name)?.baseItem || nameSlug(weapon.name)).toLowerCase();
}

/**
 * The weapon types the feat entry selects: those of its designated objects. The choice is saved on one inventory object (the pick), the effect belongs to its type,
 * so every weapon of that type has it, copies added later included, and it stays when the designated copy is gone
 */
export function designatedAristocraticTypesFor(character: Character, list: unknown[] | undefined, entry: Pick<CharacterFeat, 'choiceMap' | 'choices' | 'designatedWeapons'>): string[] {
    return validPicks(character, list, entry).map(p => weaponTypeOf(p.weapon));
}

/** The inventory objects the feat entry designates: the valid picks whose copy is still there */
export function designatedAristocraticArmsFor(character: Character, list: unknown[] | undefined, entry: Pick<CharacterFeat, 'choiceMap' | 'choices' | 'designatedWeapons'>): string[] {
    return validPicks(character, list, entry).map(p => p.instanceId).filter(id => !!resolveDesignated(character, id));
}
