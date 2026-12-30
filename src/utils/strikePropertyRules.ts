/**
 * `AdjustStrike` rules that ADD a trait, a material or a property rune to a Strike (Foundry: `mode` add, `property` `traits` / `weapon-traits` /
 * `materials` / `property-runes`): what the shared reader (grantedStrikeAlterations.ts `applyStrikeRuleProperties`), the situational panel
 * (the rules that wait for the target or a choice are manual confirmations there) and the coverage detector (K16) all agree on.
 *
 * Leaf module: it imports data only, so every one of them can import it.
 */
import { PROPERTY_RUNES } from '../data/weaponRunes';

export type StrikePropertyKind = 'trait' | 'material' | 'rune';

const KIND_BY_PROPERTY: Record<string, StrikePropertyKind> = {
    traits: 'trait',
    'weapon-traits': 'trait',
    materials: 'material',
    'property-runes': 'rune',
};

/** The rule shape the readers handle: an `add` of a plain name. (Range increments are written by hand, audit rangeRules.) */
export function strikePropertyKind(rule: Record<string, unknown>): StrikePropertyKind | undefined {
    if (rule.key !== 'AdjustStrike' || (rule.mode !== undefined && rule.mode !== 'add')) return undefined;
    return typeof rule.property === 'string' ? KIND_BY_PROPERTY[rule.property] : undefined;
}

/** The `itemId` Foundry gives the basic Fist (an unarmed Strike that is not stored in the inventory) */
export const FIST_ITEM_ID = 'xxxxxxFISTxxxxxx';

/**
 * Feats whose `ItemAlteration` traits are NOT read by the shared reader (`strikeAlterationTraits`) because another module already applies them with
 * the rest of the feat (the toggle is the action itself, spent by the Strike: strikeTraitToggles.ts; the grip of the shield: agileShieldGrip.ts).
 * Reading them here too would show the traits twice or outside the action that gives them.
 */
export const ITEM_ALTERATION_DEDICATED_SLUGS: ReadonlySet<string> = new Set(['follow-up-assault', 'toppling-dance', 'wolf-drag', 'jousting-mount', 'agile-shield-grip', 'death-from-above']);

/**
 * Feats whose trait is for ONE Strike of an action («Make a Strike. This Strike gains the holy trait»: Blessed Sentinel; the leap of Death from Above; the critical hit of
 * Overwhelming Blow, whose deadly d12 REPLACES the weapon's own deadly trait): the shared reader does not apply them, a toggle that stays on across Strikes would be wrong.
 * They stay uncovered in the K16 audit until the toggle is spent by the Strike (strikeTraitToggles.ts `singleUse`).
 */
export const ITEM_ALTERATION_PER_ACTION_SLUGS: ReadonlySet<string> = new Set([
    'blessed-sentinel', 'overwhelming-blow',
    // (The Jistkan War Crossbow's Bolt of War is no longer here: its switch stays on while the player wants the splash trait and the 10 splash damage, lotto I1)
]);

/** Feats whose `damage-dice-faces` step another module already applies (Shield Warfare: the shield die of the shield modules, with Everstand Stance): read elsewhere, never twice */
export const FACES_READ_ELSEWHERE_SLUGS: ReadonlySet<string> = new Set(['shield-warfare']);

/**
 * `ItemAlteration` `damage-dice-faces` (upgrade / downgrade) on the weapons the sheet holds, which the shared reader applies (Grasping Reach: one step down, Shield Warfare:
 * one step up). Not these: the Fist (the hand-written list of fistStrike.ts), the Strike a rule gives that the predicate names (`item:slug:`, a tag: alterStrike), Deadly
 * Simplicity (clericWeapon.ts), a tag the sheet never gives, a choice (`{item|`), and the `override` of Guerrilla Weaponry.
 */
export function itemAlterationFacesRead(rule: Record<string, unknown>, sourceSlug: string): boolean {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'damage-dice-faces' || rule.itemType !== 'weapon' || rule.itemId !== undefined) return false;
    if (rule.mode !== 'upgrade' && rule.mode !== 'downgrade') return false;
    if (sourceSlug === 'deadly-simplicity' || FACES_READ_ELSEWHERE_SLUGS.has(sourceSlug)) return false;
    const predicate = JSON.stringify(rule.predicate ?? '');
    return !/item:slug:|item:tag:|\{item\||\{actor\|/.test(predicate);
}

/**
 * `ItemAlteration` `damage-dice-faces` with mode `override` and a plain number (Guerrilla Weaponry: «a blowgun's base damage increases from 1 to a 1d4 damage die», Pathfinder Battlecry!):
 * the die the weapon takes, whatever it had (a blowgun has no die: a step could not give it one). Returns the faces, undefined for any other rule (lotto I1).
 */
export function itemAlterationFacesOverride(rule: Record<string, unknown>): number | undefined {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'damage-dice-faces' || rule.itemType !== 'weapon' || rule.itemId !== undefined || rule.mode !== 'override') return undefined;
    if (typeof rule.value !== 'number' || ![4, 6, 8, 10, 12].includes(rule.value)) return undefined;
    return /item:slug:|item:tag:|\{item\||\{actor\|/.test(JSON.stringify(rule.predicate ?? '')) ? undefined : rule.value;
}

/**
 * `ItemAlteration` that ADDS or REMOVES a trait of a weapon Strike (Foundry: `property` `traits`, `mode` add / remove, `itemType` weapon, or no type with the
 * `itemId` of the Fist or of the rule's own item). The ones that name another kind of item (spell, action, feat, armor, shield) alter that item, not a Strike.
 */
export function itemAlterationTraitMode(rule: Record<string, unknown>): 'add' | 'remove' | undefined {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'traits') return undefined;
    if (rule.mode !== 'add' && rule.mode !== 'remove') return undefined;
    if (rule.itemType !== undefined && rule.itemType !== 'weapon') return undefined;
    const id = rule.itemId;
    if (id !== undefined && id !== FIST_ITEM_ID && id !== '{item|id}' && id !== '{item|_id}') return undefined;
    return rule.mode;
}

/**
 * `ItemAlteration` `damage-type` `override` of a weapon (lotto H4, L16): Firework Technician Dedication «These vials … deal fire damage instead of acid» (`item:slug:versatile-vial`).
 * The new type, or undefined when the rule is not that (another property or mode, an item that is not a weapon, a type chosen at the table).
 */
export function itemAlterationDamageType(rule: Record<string, unknown>): string | undefined {
    if (rule.key !== 'ItemAlteration' || rule.property !== 'damage-type' || rule.mode !== 'override') return undefined;
    if (rule.itemType !== undefined && rule.itemType !== 'weapon') return undefined;
    return typeof rule.value === 'string' && rule.value !== '' && !rule.value.includes('{') ? rule.value : undefined;
}

/**
 * Firework Technician Special: «If you have Quick Alchemy from another source (such as the alchemist class or multiclass archetype) … Each time you create a versatile vial, you
 * choose whether it's a standard vial or pyrotechnic vial»: the type is a choice at creation, so the dedication's fire is not forced on the vials of an alchemist.
 */
export function fireworkTypeIsChosen(source: { slug?: string }, facts: { classSlug?: string; classSlugs?: ReadonlySet<string>; featSlugs?: ReadonlySet<string> }): boolean {
    // the Alchemist as the class or the Dual Class second class
    const alchemist = facts.classSlugs ? facts.classSlugs.has('alchemist') : facts.classSlug === 'alchemist';
    return source.slug === 'firework-technician-dedication' && (alchemist || !!facts.featSlugs?.has('alchemist-dedication'));
}

/** Does the rule alter the traits of its OWN item (`itemId` `{item|id}`), or name it in its predicate (`item:id:{item|id}`)? */
export function itemAlterationIsOwn(rule: Record<string, unknown>): boolean {
    return rule.itemId === '{item|id}' || rule.itemId === '{item|_id}' || predicateAtomList(rule.predicate).some(isOwnItemAtom);
}

/** The positive atoms of a predicate (a list or an `and`): what it REQUIRES; `or` / `not` branches are left alone */
function predicateAtomList(predicate: unknown, out: unknown[] = []): unknown[] {
    if (Array.isArray(predicate)) predicate.forEach(p => predicateAtomList(p, out));
    else if (predicate && typeof predicate === 'object' && Array.isArray((predicate as { and?: unknown }).and)) predicateAtomList((predicate as { and: unknown[] }).and, out);
    else out.push(predicate);
    return out;
}

/** The predicate of an `ItemAlteration` without its own-item atoms (`item:id:{item|id}`, checked apart against the Strike): undefined when nothing is left */
export function itemAlterationPredicate(rule: Record<string, unknown>): unknown {
    if (rule.predicate === undefined) return undefined;
    if (!Array.isArray(rule.predicate)) return isOwnItemAtom(rule.predicate) ? undefined : rule.predicate;
    const rest = rule.predicate.filter(a => !isOwnItemAtom(a));
    return rest.length === 0 ? undefined : rest;
}

/**
 * Why an `ItemAlteration` traits rule is NOT read by the shared reader (the coverage detector asks the same question as the reader), or null when it is:
 *  - it alters something that is not a weapon Strike (a spell, an action, a feat, armor, a shield) or is not an `add` / `remove` of a trait;
 *  - the trait is the sheet's own pick of somebody else (`{actor|flags…}`: the tradition of a breath), or the predicate names a tag the sheet never gives
 *    (`item:tag:physical-ikon:{item|…}`).
 * The rules of the dedicated sources (ITEM_ALTERATION_DEDICATED_SLUGS) are null here: another module applies them.
 */
export function itemAlterationTraitNotRead(rule: Record<string, unknown>, sourceSlug = ''): string | null {
    if (itemAlterationTraitMode(rule) === undefined) return 'not-weapon-strike';
    if (ITEM_ALTERATION_PER_ACTION_SLUGS.has(sourceSlug)) return 'per-action';
    if (JSON.stringify(rule.value ?? '').includes('{actor|')) return 'actor-value';
    const predicate = JSON.stringify(itemAlterationPredicate(rule) ?? '');
    if (predicate.includes('{item|')) return 'item-choice';
    // A tag the sheet never gives to a Strike (the thrown Strike of Hurl at the Horizon, the mutagen Strike, the Deadly Grace weapon): the atom can never hold
    for (const m of predicate.matchAll(/item:tag:([a-z0-9:-]+)/g)) if (!STRIKE_TAGS_GIVEN.has(m[1])) return 'tag-not-given';
    return null;
}

/** Sources whose `runes-potency` / `runes-striking` another module already reads (the Rod of Razors' flechette: `@item.system.runes.*` = the runes of the item itself, `grantedStrikeRunes`) */
export const RUNES_READ_ELSEWHERE_SLUGS: ReadonlySet<string> = new Set(['rod-of-razors']);

/**
 * `ItemAlteration` `runes-potency` / `runes-striking` (lotto F2): a weapon the sheet holds, or the Strike an item gives, acts as if it carried that rune («You gain the benefits
 * of a +2 weapon potency rune with these unarmed attacks»: Phantom Shroud; the Lion's Shield's head, Unholy Plate's horns, Berserker's Cloak's jaws and claws, Dwarven Thrower for a dwarf).
 * The mode is always `upgrade`: the rune is the HIGHER of the real one and this one, never their sum.
 *
 * Why a rule is NOT read, or null when the shared reader (`strikeAlterationRunes`) handles it (the coverage detector asks the same question):
 *  - the value is not a plain number (a formula over the level of the item, `@item.system.runes.*`) or the mode is not `upgrade`;
 *  - the item is chosen at the table (`itemId` `{item|flags…}`: an oil, a crystal, Conductive Weapon) or the predicate holds a choice;
 *  - the predicate reads a roll option the sheet never has (light, environment, an effect's own option) or a tag the sheet never gives to a Strike.
 */
export function itemAlterationRuneNotRead(rule: Record<string, unknown>, sourceSlug = ''): string | null {
    if (rule.key !== 'ItemAlteration' || (rule.property !== 'runes-potency' && rule.property !== 'runes-striking')) return 'not-rune';
    if (RUNES_READ_ELSEWHERE_SLUGS.has(sourceSlug)) return 'read-elsewhere';
    if (rule.mode !== 'upgrade' || typeof rule.value !== 'number') return 'value-or-mode';
    if (rule.itemType !== undefined && rule.itemType !== 'weapon') return 'not-weapon';
    const id = rule.itemId;
    if (id !== undefined && id !== '{item|id}' && id !== '{item|_id}') return 'item-choice';
    const predicate = JSON.stringify(rule.predicate ?? '');
    if (predicate.includes('{item|')) return 'item-choice';
    for (const m of predicate.matchAll(/item:tag:([a-z0-9:-]+)/g)) if (!STRIKE_TAGS_GIVEN.has(m[1]) && m[1] !== INSTINCT_UNARMED_STRIKE_TAG) return 'tag-not-given';
    // Only atoms the Strike or the sheet decides (item:slug / category / group / base / trait, self:…, a level comparison). Lotto H6: the light and the environment of the item's OWN
    // toggle (Gloom Blade `lighting:dim-light`, Frost Fair Yanyuedao `environment:severe-cold`: a row of the situational panel, `strikeRuneToggleRows`) are the player's declaration
    for (const m of predicate.matchAll(/"([a-z][a-z0-9:-]*)"/g)) {
        const atom = m[1];
        if (['and', 'or', 'not', 'gte', 'lte', 'gt', 'lt', 'eq'].includes(atom)) continue;
        if (!/^(?:item:(?:slug|category|group|base|trait|tag):|self:|lighting:|environment:)/.test(atom)) return 'undecidable-atom';
    }
    return null;
}

/** The `item:tag:` values the sheet gives to a Strike (the `other-tags` ItemAlteration of the Strike-granting features: grantedUnarmedStrikes.ts; the verdant weapon of the Druid) */
export const STRIKE_TAGS_GIVEN: ReadonlySet<string> = new Set(['sarangay-horns', 'lizardfolk-claws', 'vicious-goloma-claw', 'anadi-fangs', 'draconic-aspect', 'verdant-weapon']);

/**
 * The tag of the unarmed Strikes the barbarian's instinct gives (Bestial Rage's jaws and claws: `animal-instinct-*` Strikes): Berserker's Cloak raises exactly these (lotto H6).
 * Given ONLY to the rune reader (`strikeAlterationRunes`), so it is NOT in STRIKE_TAGS_GIVEN: the trait rules that name it (Instinct Crown, Animalistic Brutality) stay unread.
 */
export const INSTINCT_UNARMED_STRIKE_TAG = 'instinct-unarmed-strike';

/** The `definition` atoms of a rule as a list */
export function definitionAtoms(rule: Record<string, unknown>): unknown[] {
    return Array.isArray(rule.definition) ? rule.definition : rule.definition === undefined ? [] : [rule.definition];
}

/** `item:id:{item|id}` / `{item|_id}`: the rule belongs to its own item (or to the Strike its own feat gives) */
export const isOwnItemAtom = (a: unknown): boolean => a === 'item:id:{item|id}' || a === 'item:id:{item|_id}';

/** Sources (feat slugs) whose `item:id:{item|flags...<flag>}` atom names the weapon the player DESIGNATED (designatedItems.ts: the pick is an inventory `instanceId`) */
export const DESIGNATING_SOURCE_SLUGS: ReadonlySet<string> = new Set(['signature-weapon']);

/** The adjustment item whose traits go to the shield it is designated for (`ruleChoices.designatedShield` of its inventory entry) */
export const SHIELD_AUGMENTATION_SLUG = 'shield-augmentation';
/** Key of the item's `ruleChoices` / rule selections that holds the instanceId of the shield the item is designated for */
export const DESIGNATED_SHIELD_KEY = 'designatedShield';

/**
 * The predicate of a Shield Augmentation rule with its own roll-option atoms (`shield-augmentation:backswing`: the ChoiceSets of the item set the option to the pick) settled by
 * the item's picks: an atom holds when its value is one of the picks (`traitOne`, `traitTwo`). Other atoms are left alone. (An atom becomes `{ and: [] }` = true or `{ or: [] }` = false.)
 */
export function resolveAugmentationAtoms(predicate: unknown, selections: Record<string, unknown>): unknown {
    const picks = [selections.traitOne, selections.traitTwo].filter((v): v is string => typeof v === 'string');
    const walk = (p: unknown): unknown => {
        if (typeof p === 'string') {
            const m = /^shield-augmentation:([a-z-]+)$/.exec(p);
            return m ? (picks.includes(m[1]) ? { and: [] } : { or: [] }) : p;
        }
        if (Array.isArray(p)) return p.map(walk);
        if (p && typeof p === 'object') return Object.fromEntries(Object.entries(p as Record<string, unknown>).map(([k, v]) => [k, walk(v)]));
        return p;
    };
    return walk(predicate);
}

/** Does the rule list hold the AdjustStrike of a shield adjustment (`definition` `item:group:shield`, Shield Augmentation)? Then the item's card offers the shield to designate */
export function isShieldAdjustment(rules: unknown): boolean {
    return Array.isArray(rules) && (rules as Array<Record<string, unknown>>).some(r => r?.key === 'AdjustStrike' && JSON.stringify(r.definition ?? '').includes('item:group:shield'));
}

/** The flag of a `item:id:{item|flags.system.rulesSelections.<flag>}` atom (a pick of the rule's own source), or undefined for any other atom */
export function designatedAtomFlag(atom: unknown): string | undefined {
    if (typeof atom !== 'string' || !atom.startsWith('item:id:')) return undefined;
    return /\{item\|flags\.(?:pf2e|system)\.(?:rulesSelections\.)?([\w.-]+)\}/.exec(atom)?.[1];
}

/** A property rune name as Foundry writes it (`ghost-touch`) -> the id of the app's rune table (`ghostTouch`); undefined when the table has no such rune */
export function strikeRuneId(slug: string): string | undefined {
    const id = slug.replace(/-([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
    return PROPERTY_RUNES[id] ? id : undefined;
}

/**
 * Sources whose `AdjustStrike` another module already reads (the sanctification of the Exemplar and the Champion: championSanctification.ts) or
 * whose effect belongs to somebody else (the aura of Aura of Faith gives the trait to the Strikes of an ally; the sheet has no allies' Strikes):
 * the shared reader leaves them alone.
 */
const READ_ELSEWHERE_SLUGS = new Set([
    'sanctified-soul', 'effect-aura-of-faith', 'aura-of-faith',
    // Megaton Strike: its `unstable` is part of the tick «Megaton Strike, unstable function» (classFeatureStrikes.ts), not a trait of every Strike
    'megaton-strike',
]);

/**
 * Why a rule is NOT read, or null when the shared reader handles it (the coverage detector asks the same question as the reader):
 *  - a weapon chosen by the player at the table (`item:id:{item|flags...}`: Signature Weapon), a trait chosen on the item (Shield Augmentation: `item:group:shield`
 *    with the traits picked on the item), a tag the sheet never gives (`item:tag:verdant-weapon`);
 *  - sources read elsewhere or about somebody else's Strikes (READ_ELSEWHERE_SLUGS, `parent:origin:` atoms of an aura).
 * Whether the item is a weapon (an own rule of ammunition has no Strike to land on) is the detector's own check: it needs the weapon catalog.
 */
export function strikePropertyNotRead(rule: Record<string, unknown>, sourceSlug: string): string | null {
    if (strikePropertyKind(rule) === undefined) return 'not-add';
    if (READ_ELSEWHERE_SLUGS.has(sourceSlug)) return 'read-elsewhere';
    // The weapon the source DESIGNATES (Signature Weapon: `item:id:{item|flags...weapon}`) is read against the inventory entry of the Strike (designatedItems.ts)
    const designating = DESIGNATING_SOURCE_SLUGS.has(sourceSlug);
    const text = JSON.stringify(definitionAtoms(rule).filter(a => !isOwnItemAtom(a) && !(designating && designatedAtomFlag(a) !== undefined)));
    if (text.includes('{item|')) return 'item-choice';
    // Shield Augmentation (an adjustment item): the traits are chosen on the item (`ruleChoices`) and the shield that bears it is DESIGNATED on the item too
    // (`ruleChoices.designatedShield`, the shield's instanceId): it applies to the Shield Bash of that shield only (grantedStrikeAlterations.ts)
    if (text.includes('item:group:shield') && sourceSlug !== SHIELD_AUGMENTATION_SLUG) return 'shield-augmentation';
    if (JSON.stringify(rule.predicate ?? '').includes('parent:origin')) return 'aura-of-other';
    return null;
}
