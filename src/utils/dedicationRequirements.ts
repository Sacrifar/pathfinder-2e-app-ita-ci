import type { Character, CharacterFeat } from '../types/character';
import { CUSTOM_ID_PREFIX } from '../types/customPack';
import { foundryIdToClassName } from '../data/classProgressions';
import { REMASTER_ALIASES } from '../data/remasterAliases.generated';
import { skills } from '../data/skills';
import { featNameKey } from './foundrySlug';
import { isProjection } from './projectionMark';
import { getAdditionalFeatOffer, isAdditionalFeatOfArchetype, isAnyAdditionalFeat } from '../data/archetypeAdditionalFeats';
import { grantParents } from './redundantFeatCopies';

export interface FeatFacts {
    id?: string;
    name: string;
    traits: string[];
    prerequisites: string[];
    requiredDedications?: string[];
    archetypeFolder?: string;
    /** Other ids the feat is referenced under (slug / Foundry _id), used by `grantedBy`. */
    ids?: string[];
}

export type FeatResolver = (featId: string) => FeatFacts | undefined;

export interface UnmetFeat {
    feat: CharacterFeat;
    /** Dedication feat names (Foundry names) the feat needs and the character does not own. */
    missing: string[];
}

const indexed = new WeakMap<FeatFacts, Membership>();

// Injected by the loader to avoid importing it through featSlotUsage. Picker
// copies and Custom Pack feats need the same parents as the current catalog.
let currentCatalog: (() => FeatFacts[] | undefined) | undefined;
let packClassNames: () => string[] = () => [];
let classFeatTraits: (classId: string) => string[] = () => [];
export function registerDedicationCatalog(getCatalog: () => FeatFacts[] | undefined, getPackClassNames: () => string[],
    getClassFeatTraits: (classId: string) => string[]): void {
    currentCatalog = getCatalog;
    packClassNames = getPackClassNames;
    classFeatTraits = getClassFeatTraits;
}

type Classes = Partial<Pick<Character, 'classId' | 'secondaryClassId' | 'variantRules'>>;

// Player Core 2 pp. 125, 223. Foundry combines the Monk and Wrestler printings.
// The Monk trait is not membership in the Monk archetype. A null classId
// means an archetype slot, undefined checks either active class.
export const FORM_LOCK = 'form-lock';
export function isMonkFormLock(id: string | undefined, c: Classes, classId?: string | null): boolean {
    if (id !== FORM_LOCK || classId === null) return false;
    const monk = (key?: string) => !!key && (!classId || key === classId) && foundryIdToClassName[key] === 'monk';
    return monk(c.classId) || (!!c.variantRules?.dualClass && monk(c.secondaryClassId));
}

export function isNativeClassPick(id: string | undefined, c: Classes, entry: CharacterFeat): boolean {
    const slot = entry.slotType ?? entry.source;
    if (slot !== 'class' && slot !== 'secondClass') return false;
    const second = (slot === 'secondClass') !== isProjection(c);
    return isMonkFormLock(id, c, (second ? c.secondaryClassId : c.classId) ?? null);
}

/** A condition written before a Dedication: an existing feat (its current name), an ability score or level, or other
 * text, such as a rank or "member of the guild". `or`: an alternative to what follows, otherwise needed with it. */
export interface LeadingCondition {
    text: string;
    kind: 'feat' | 'number' | 'text';
    or: boolean;
}

interface Clause {
    names: string[];
    before: LeadingCondition[];
}

const JOIN = '(?:\\s*,\\s*(?:(?:and|or)\\s+)?|\\s+(?:and|or)\\s+)';
const SEPARATOR = /\s*[,;]\s*(?:(?:and|or)\s+)?|\s+(?:and|or)\s+/gi;
const PLAIN = '(?:(?!\\s(?:and|or)\\s)[^,;])'; // no separator inside
const MORE = '(?:higher|more|better|greater|above)\\b'; // "level 4 or higher", "2 or more guilds": this «or» joins nothing
// After the first one, a subject must be recognizable: "expert in Stealth and Sword Dedication" does not list a skill «Sword».
// A new rank starts another condition.
const RANK = '(?:untrained|trained|expert|master|legendary) in ';
const SUBJECT = `(?!${RANK})(?:${skills.map(s => s.name).join('|')}|perception|fortitude|reflex|will|${PLAIN}*\\b(?:lore|armor|defense|weapons|attacks|saves|dcs?))`;
const ABILITY = '(?:str(?:ength)?|dex(?:terity)?|con(?:stitution)?|int(?:elligence)?|wis(?:dom)?|cha(?:risma)?)';
const RANKED = new RegExp(`^${RANK}${PLAIN}+(?:${JOIN}${SUBJECT})*(?: or ${MORE})?$`, 'i');
const NUMBER = new RegExp(`^(?:${ABILITY}(?:${JOIN}${ABILITY})* \\+?\\d+|level \\d+|\\d+(?:st|nd|rd|th)[ -]level)(?: or ${MORE})?$`, 'i');
const ARTICLE = /^(?:the|a|an)\s+/i;
// Case-sensitive: "or higher" goes on with a condition, "or Greater Ghost" starts a name.
const STARTS_WITH_MORE = new RegExp(`^${MORE}`);
const PLAIN_TEXT = new RegExp(`^(?:(?!\\s(?:[Aa][Nn][Dd]|[Oo][Rr])\\s(?!\\s*${MORE}))[^,;])+$`);
/** Conditions are written in lower case, names of Dedications are not. "the Sword" and "The sword" are names. */
const isLowerCase = (text: string) => [text, text.replace(ARTICLE, '')].every(part => /^\p{Ll}/u.test(part));

/** The current name of a feat, however a requirement spells it: the readers compare names, so the prerequisite, the
 * membership and the suspension agree. */
const currentName = (index: CatalogIndex | undefined, name: string) =>
    index?.featNames.get(name.trim().toLowerCase()) ?? index?.featNames.get(featNameKey(name));

/** Split after a complete Dedication, never at punctuation inside its name.
 * A shortened list is unambiguous only if all its entries are known, and what
 * comes before a Dedication is taken off only when it is a known condition or
 * a piece of lower-case text before a name with a capital letter. */
function parseRequirement(requirement: string, index?: CatalogIndex): Clause[] {
    const entry = (name: string) => {
        const found = currentName(index, name);
        return found && / dedication$/i.test(found) ? found : undefined;
    };
    const condition = (text: string): Omit<LeadingCondition, 'or'> | undefined => {
        const feat = currentName(index, text);
        if (feat) return { text: feat, kind: 'feat' };
        return NUMBER.test(text) ? { text, kind: 'number' } : RANKED.test(text) ? { text, kind: 'text' } : undefined;
    };
    /** `lower`: the name left at the end is in lower case too, so other lower-case text before it can be part of it. */
    type Reading = Clause & { known: boolean; or: boolean; lower: boolean };
    const readings = new Map<string, Reading>(); // each ending of the text is read once
    const read = (text: string): Reading => {
        const reading = readings.get(text) ?? readNew(text);
        readings.set(text, reading);
        return reading;
    };
    const readNew = (text: string): Reading => {
        const name = text.replace(ARTICLE, '');
        const known = entry(text) ?? entry(name);
        // Keep a deleted or renamed entry intact, even when its last word
        // alone would match another archetype.
        let best: Reading = { names: [known ?? name], before: [], known: !!known, or: false, lower: isLowerCase(text) };
        if (known) return best;
        for (const separator of text.matchAll(SEPARATOR)) {
            const head = text.slice(0, separator.index);
            const joint = /and|or/i.exec(separator[0])?.[0].toLowerCase() ?? separator[0].trim();
            const short = joint === ',' || joint === 'or' ? entry(head + ' Dedication') : undefined;
            const found = short ? undefined : condition(head);
            const other = !short && !found && isLowerCase(head) && PLAIN_TEXT.test(head);
            if (!short && !found && !other) continue;
            const tail = text.slice(separator.index + separator[0].length);
            const rest = read(tail);
            // "level 4 or higher; ..." does not split at its «or», unless a feat or a Dedication has that name ("or greater mercy").
            if (!/[,;]/.test(separator[0]) && STARTS_WITH_MORE.test(tail)
                && !currentName(index, tail.split(SEPARATOR)[0]) && (!rest.known || rest.before.length)) continue;
            if (short) {
                if (rest.known) return { ...rest, names: [short, ...rest.names], or: true };
                continue;
            }
            if (other && rest.lower) continue;
            // The commas of a list take its conjunction: "A, B, or C".
            const or = joint === 'or' || (joint === ',' && rest.or);
            best = { ...rest, before: [{ ...(found ?? { text: head, kind: 'text' }), or }, ...rest.before], or };
            if (rest.known) return best;
        }
        return best;
    };
    const text = requirement.trim();
    const exact = entry(text);
    if (exact) return [{ names: [exact], before: [] }];
    return text.split(/(?<=[\s-]dedication)\b\s*(?:[,;]\s*(?:(?:and|or)\s+)?|(?:or|and)\s+)/i).flatMap(part => {
        const full = /^(.+?[\s-]dedication)\b/i.exec(part.trim())?.[1];
        const { names, before, known } = read(full ?? part.trim() + ' Dedication');
        // Without the word, "Celebrity or Dandy" can only be archetypes, "Fighter or Monk" asks for a class.
        const list = known && names.length > 1 && !before.length && !names.some(name => index?.classEntries.has(featNameKey(name)));
        return full || list ? [{ names, before }] : [];
    });
}

function explicitNames(prerequisites: string[], index?: CatalogIndex): string[] {
    return [...new Set(prerequisites.flatMap(req => parseRequirement(req, index).flatMap(clause => clause.names)))];
}

/** The alternatives of a requirement that names Dedications. */
export function dedicationRequirement(requirement: string): Clause[] {
    const catalog = currentCatalog?.();
    return parseRequirement(requirement, catalog && catalogIndex(catalog));
}

export function getRequiredDedications(feat: FeatFacts): string[] {
    const required = feat.requiredDedications ?? indexed.get(feat)?.required;
    if (required) return required;
    const catalog = currentCatalog?.();
    const index = catalog && catalogIndex(catalog);
    return index && feat.traits.includes('archetype') && !isArchetypeDedication(feat)
        ? index.lookup(feat).required : explicitNames(feat.prerequisites, index);
}

/**
 * Check if a feat is an Archetype Dedication feat
 */
export function isArchetypeDedication(feat: FeatFacts): boolean {
    const name = feat.name.toLowerCase();
    if (!name.endsWith(' dedication')) return false; // not "Dedication to the Five" / halfling "Unassuming Dedication"
    const traits = feat.traits.map(t => t.toLowerCase());
    // Standard archetypes carry `archetype`; Sanguimancer only `dedication`; the mythic destiny archetypes
    // (Archfiend, Godling, Wildspell...) carry `destiny` + `mythic`. Halfling's Unassuming Dedication has none of them.
    return traits.includes('archetype') || traits.includes('dedication') || (traits.includes('destiny') && traits.includes('mythic'));
}

/**
 * Extract the archetype name from a dedication feat name
 * e.g., "Bastion Dedication" -> "bastion"
 */
export function getArchetypeNameFromDedication(featName: string): string {
    return featName.toLowerCase().replace('dedication', '').trim();
}

/**
 * Item archetypes (artifacts) have no Dedication: their level-2 feat is the entry point, and the archetype is
 * not subject to the two-feat rule of Dedications. Entry feat name -> archetype name (lowercase).
 */
export const ARCHETYPE_ENTRY_FEATS: Readonly<Record<string, string>> = {
    'First Frost': 'gelid shard',
    'Spectral Dagger': 'splinter of finality',
    'Ursine Avenger Form': 'ursine avenger hood',
};

/** The entry feat of an item archetype (no Dedication), if this feat is one. */
export function isArchetypeEntryFeat(feat: FeatFacts): boolean {
    return !!feat.archetypeFolder && ARCHETYPE_ENTRY_FEATS[feat.name] !== undefined && feat.traits.some(t => t.toLowerCase() === 'archetype');
}

interface Membership {
    required: string[];
    archetypes: string[];
    /** Only links that can lead to an Additional Feat. Ownership depends on the sheet. */
    additionalParents?: FeatFacts[];
}

interface CatalogIndex {
    /** Archetype feats by lower-case name. */
    byName: Map<string, FeatFacts>;
    /** Current name of every feat by lower-case name, then by `featNameKey`, then by the key of its name before the Remaster. */
    featNames: Map<string, string>;
    /** `featNameKey` of the Dedications named after a class. */
    classEntries: Set<string>;
    lookup: (f: FeatFacts) => Membership;
}

const catalogs = new WeakMap<FeatFacts[], CatalogIndex>();
const catalogIndex = (feats: FeatFacts[]) => catalogs.get(feats) ?? buildLookup(feats, packClassNames());
const empty: Membership = { required: [], archetypes: [] };

/** One lookup per catalog. A Custom Pack revision has its own parents and must not
 * change the cached requirements of official feats. Picker copies can also use it. */
function buildLookup(feats: FeatFacts[], packClasses: string[] = []): CatalogIndex {
    const byName = new Map<string, FeatFacts>();
    const featNames = new Map<string, string>();
    const spell = (key: string, name: string) => { if (!featNames.has(key)) featNames.set(key, name); };
    for (const f of feats) spell(f.name.toLowerCase(), f.name);
    for (const f of feats) spell(featNameKey(f.name), f.name);
    for (const [old, name] of REMASTER_ALIASES.feats) spell(featNameKey(old), name); // feats-grezzo: tabella dei vecchi nomi, non i talenti di una scheda
    const classEntries = new Set([...Object.values(foundryIdToClassName), ...packClasses].map(name => featNameKey(name + ' Dedication')));
    const index = { byName, featNames, classEntries, lookup };
    const folders = new Map<string, FeatFacts[]>();
    const memo = new WeakMap<FeatFacts, Membership>();
    const eligible = (f: FeatFacts) => f.traits.some(t => t.toLowerCase() === 'archetype'
        || (f.archetypeFolder && t.toLowerCase() === 'mythic')) || isArchetypeDedication(f);
    for (const f of feats) {
        if (!eligible(f)) continue;
        const key = f.name.toLowerCase();
        if (!byName.has(key)) byName.set(key, f);
        if (!f.archetypeFolder || !(isArchetypeDedication(f) || isArchetypeEntryFeat(f))) continue;
        const entries = folders.get(f.archetypeFolder) ?? [];
        entries.push(f);
        folders.set(f.archetypeFolder, entries);
    }

    const named = (required: string[]): Membership => ({ required, archetypes: required.map(getArchetypeNameFromDedication) });
    function resolve(f: FeatFacts): Membership {
        if (!eligible(f)) return empty;
        // An entry starts its own archetype, even if it requires another Dedication.
        if (isArchetypeDedication(f)) return named([f.name]);
        if (isArchetypeEntryFeat(f)) return { required: [], archetypes: [ARCHETYPE_ENTRY_FEATS[f.name]] };
        const direct = explicitNames(f.prerequisites, index);
        if (direct.length) return named(direct);
        const folder = f.archetypeFolder && folders.get(f.archetypeFolder);
        if (folder && folder.length === 1) return lookup(folder[0]);
        const parents = f.prerequisites.flatMap(p => {
            const parent = byName.get(currentName(index, p)?.toLowerCase() ?? '');
            return parent ? [parent] : [];
        });
        const memberships = parents.map(lookup);
        const archetypes = [...new Set(memberships.flatMap(p => p.archetypes))];
        if (archetypes.length) {
            const result: Membership = { required: [...new Set(memberships.flatMap(p => p.required))], archetypes };
            if (!f.archetypeFolder && f.id?.startsWith(CUSTOM_ID_PREFIX)) {
                result.additionalParents = parents.filter((p, i) => p.id?.startsWith(CUSTOM_ID_PREFIX)
                    ? memberships[i].additionalParents?.length : isAnyAdditionalFeat(p.name));
            }
            return result;
        }
        // A trait can identify a Custom Pack feat, but never creates a missing-Dedication warning.
        return { required: [], archetypes: f.traits.map(t => t.toLowerCase()).filter(t => t !== 'archetype') };
    }
    function lookup(f: FeatFacts): Membership {
        const known = indexed.get(f) ?? memo.get(f);
        if (known) return known;
        memo.set(f, empty); // break malformed prerequisite cycles
        const result = resolve(f);
        memo.set(f, result);
        return result;
    }
    catalogs.set(feats, index);
    return index;
}

export function declaredArchetypes(feat: FeatFacts, catalog: FeatFacts[]): string[] {
    return catalogIndex(catalog).lookup(feat).archetypes;
}

/** Called only after ruling out a native archetype. A class pick can also be native to the class. */
export function additionalPickOwner(character: Classes, entry: CharacterFeat, feat: FeatFacts, names: string[]): string | undefined {
    if (!isAnyAdditionalFeat(feat.name)) return undefined;
    if (entry.slotType !== 'archetype') {
        if (entry.slotType && entry.slotType !== 'class' && entry.slotType !== 'secondClass') return undefined;
        if (entry.grantedBy || entry.source === 'bonus' || entry.source === 'heritage') return undefined;
        const classId = entry.slotType === 'secondClass' ? character.secondaryClassId : character.classId;
        const traits = classId ? classFeatTraits(classId) : [];
        if (feat.traits.some(t => traits.includes(t.toLowerCase()))) return undefined;
    }
    return names.find(name => {
        const offer = getAdditionalFeatOffer(feat.name, [name]);
        return offer && offer.level <= entry.level;
    });
}

/** Follow only picks already in play. The catalog keeps the original Dedication for missing links and warnings. */
export function inheritedAdditionalOwner(
    feat: FeatFacts, character: Classes, level: number, inPlay: () => Iterable<CharacterFeat>, resolve: FeatResolver,
): string | undefined {
    if (!feat.id?.startsWith(CUSTOM_ID_PREFIX)) return undefined;
    const catalog = currentCatalog?.();
    if (!catalog) return undefined;
    const { lookup } = catalogIndex(catalog);
    if (!lookup(feat).additionalParents?.length) return undefined;
    const entries = [...inPlay()].filter(e => e.level <= level).sort((a, b) => a.level - b.level)
        .map(entry => ({ entry, facts: resolve(entry.featId) }));
    const dedications = entries.flatMap(({ entry, facts }) => facts && isArchetypeDedication(facts)
        ? [{ level: entry.level, name: getArchetypeNameFromDedication(facts.name) }] : []);
    const visited = new Set<CharacterFeat>();
    function follow(child: FeatFacts, at: number): string | undefined {
        for (const parent of lookup(child).additionalParents ?? []) {
            for (const { entry, facts } of entries) {
                if (entry.level > at || facts?.id !== parent.id || visited.has(entry)) continue;
                visited.add(entry);
                if (parent.id?.startsWith(CUSTOM_ID_PREFIX)) {
                    const owner = follow(parent, entry.level);
                    if (owner) return owner;
                    continue;
                }
                const names = dedications.filter(d => d.level <= entry.level).map(d => d.name);
                if (names.some(n => lookup(parent).archetypes.includes(n)) || isNativeClassPick(parent.id, character, entry)) continue;
                const owner = additionalPickOwner(character, entry, parent, names);
                if (owner) return owner;
            }
        }
    }
    return follow(feat, level);
}

/** Keep official definitions independent of additions to the Custom Pack. */
export function indexDedications(feats: FeatFacts[]): void {
    for (const f of feats) indexed.delete(f);
    const { lookup } = buildLookup(feats);
    for (const f of feats) {
        if (f.traits.includes('archetype') && !isArchetypeDedication(f)) indexed.set(f, lookup(f));
    }
}

/** Least fixed point: only an enabled source can supply a Dedication. A cycle cannot bootstrap itself. */
export function getFeatsWithMissingDedication(feats: readonly CharacterFeat[], resolve: FeatResolver, character: Classes = {}): UnmetFeat[] {
    const resolved = feats.map(feat => ({ feat, facts: resolve(feat.featId) }));
    const owned = new Set<string>();
    const enabled = new Set<CharacterFeat>();
    const pending = new Map<CharacterFeat, { parents: CharacterFeat[]; required: string[]; facts?: FeatFacts }>();
    const enable = (feat: CharacterFeat, name?: string) => {
        enabled.add(feat);
        if (name && / dedication$/i.test(name)) owned.add(name.toLowerCase());
    };
    for (const { feat, facts } of resolved) {
        const tag = feat.grantedBy;
        const required = facts && !tag && !feat.customSlot && ['class', 'skill', 'general'].includes(feat.source)
            && facts.traits.some(t => t.toLowerCase() === 'archetype') && !/ dedication$/i.test(facts.name)
            && !isNativeClassPick(facts.id, character, feat)
            ? getRequiredDedications(facts) : [];
        let parents: CharacterFeat[] = [];
        if (tag && feat.source === 'bonus') {
            parents = resolved.filter(p => p.feat.featId === tag || p.facts?.ids?.includes(tag)).map(p => p.feat);
            parents = grantParents(parents, feat);
        }
        if (parents.length || required.length) pending.set(feat, { parents, required, facts });
        else enable(feat, facts?.name);
    }
    for (let changed = true; changed && pending.size;) {
        changed = false;
        for (const [feat, { parents, required, facts }] of pending) {
            const supported = parents.length ? parents.some(p => enabled.has(p))
                : required.some(d => owned.has(d.toLowerCase()))
                    || (facts && ([...owned].some(d => isAdditionalFeatOfArchetype(facts.name, d.replace(/ dedication$/, '')))
                        || inheritedAdditionalOwner(facts, character, feat.level, () => enabled, resolve)));
            if (!supported) continue;
            enable(feat, facts?.name);
            pending.delete(feat);
            changed = true;
        }
    }
    // Propagate the original reason through grants even when children precede their parents.
    for (let changed = true; changed && pending.size;) {
        changed = false;
        for (const info of pending.values()) {
            if (info.required.length) continue;
            const source = info.parents.find(p => pending.get(p)?.required.length);
            if (source) {
                info.required = pending.get(source)!.required;
                changed = true;
            }
        }
    }
    return [...pending].map(([feat, info]) => ({ feat, missing: info.required }));
}
