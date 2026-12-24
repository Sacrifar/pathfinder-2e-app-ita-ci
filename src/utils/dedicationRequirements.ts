import type { Character, CharacterFeat } from '../types/character';
import { foundryIdToClassName } from '../data/classProgressions';
import { isProjection } from './projectionMark';
import { isAdditionalFeatOfArchetype } from '../data/archetypeAdditionalFeats';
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
export function registerDedicationCatalog(getCatalog: () => FeatFacts[] | undefined): void {
    currentCatalog = getCatalog;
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

/** Split after a complete Dedication, never at punctuation inside its name.
 * A shortened list is unambiguous only if all its entries are known. */
function parseRequirement(requirement: string, byName?: Map<string, FeatFacts>) {
    const entry = (name: string) => {
        const f = byName?.get(name.toLowerCase());
        return f && isArchetypeDedication(f) ? f.name : undefined;
    };
    const text = requirement.trim();
    const exact = entry(text);
    if (exact) return { names: [exact] };
    const skill = /^((?:trained|expert|master|legendary) in .+?)(?:[,;]\s*|\s+and\s+)/i.exec(text);
    const rest = text.slice(skill?.[0].length ?? 0);
    const clauses = rest.split(/(?<= dedication)\b\s*(?:[,;]\s*(?:or\s+)?|(?:or|and)\s+)/i);
    const names = clauses.flatMap(clause => {
        const full = /^(.+? dedication)\b/i.exec(clause.trim())?.[1];
        const name = (full ?? clause.trim()).replace(/^(?:the|a|an)\s+/i, '');
        const known = entry(name);
        if (known) return [known];
        const parts = name.replace(/ dedication$/i, '').split(/,\s*(?:or\s+)?|\s+or\s+/i);
        if (parts.length > 1) {
            const list = parts.map(p => entry(p.trim() + ' Dedication'));
            if (list.every((n): n is string => !!n)) return list;
        }
        // Keep a deleted or renamed entry intact, even when its last word
        // alone would match another archetype.
        return full ? [name] : [];
    });
    return { names, skill: skill?.[1] };
}

function explicitNames(prerequisites: string[], byName?: Map<string, FeatFacts>): string[] {
    return [...new Set(prerequisites.flatMap(req => parseRequirement(req, byName).names))];
}

export function dedicationRequirement(requirement: string) {
    const catalog = currentCatalog?.();
    return parseRequirement(requirement, catalog && catalogIndex(catalog).byName);
}

export function getRequiredDedications(feat: FeatFacts): string[] {
    const required = feat.requiredDedications ?? indexed.get(feat)?.required;
    if (required) return required;
    const catalog = currentCatalog?.();
    const index = catalog && catalogIndex(catalog);
    return index && feat.traits.includes('archetype') && !isArchetypeDedication(feat)
        ? index.lookup(feat).required : explicitNames(feat.prerequisites, index?.byName);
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
}

const catalogs = new WeakMap<FeatFacts[], ReturnType<typeof buildLookup>>();
const catalogIndex = (feats: FeatFacts[]) => catalogs.get(feats) ?? buildLookup(feats);
const empty: Membership = { required: [], archetypes: [] };

/** One lookup per catalog. A Custom Pack revision has its own parents and must not
 * change the cached requirements of official feats. Picker copies can also use it. */
function buildLookup(feats: FeatFacts[]) {
    const byName = new Map<string, FeatFacts>();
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
        const direct = explicitNames(f.prerequisites, byName);
        if (direct.length) return named(direct);
        const folder = f.archetypeFolder && folders.get(f.archetypeFolder);
        if (folder && folder.length === 1) return lookup(folder[0]);
        const parents = f.prerequisites.flatMap(p => {
            const parent = byName.get(p.trim().toLowerCase());
            return parent ? [lookup(parent)] : [];
        });
        const archetypes = [...new Set(parents.flatMap(p => p.archetypes))];
        if (archetypes.length) return { required: [...new Set(parents.flatMap(p => p.required))], archetypes };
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
    const index = { byName, lookup };
    catalogs.set(feats, index);
    return index;
}

export function declaredArchetypes(feat: FeatFacts, catalog: FeatFacts[]): string[] {
    return catalogIndex(catalog).lookup(feat).archetypes;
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
    const pending = new Map<CharacterFeat, { parents: CharacterFeat[]; required: string[]; name?: string }>();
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
        if (parents.length || required.length) pending.set(feat, { parents, required, name: facts?.name });
        else enable(feat, facts?.name);
    }
    for (let changed = true; changed && pending.size;) {
        changed = false;
        for (const [feat, { parents, required, name }] of pending) {
            if (parents.length ? !parents.some(p => enabled.has(p))
                : !required.some(d => owned.has(d.toLowerCase()))
                    && ![...owned].some(d => isAdditionalFeatOfArchetype(name!, d.replace(/ dedication$/, '')))) continue;
            enable(feat, name);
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
