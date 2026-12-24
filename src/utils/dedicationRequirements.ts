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

const indexed = new WeakMap<FeatFacts, string[]>();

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

/** Some lists use the suffix just once ("Acrobat, Celebrity, Dandy, or Gladiator Dedication"). */
function explicitNames(feat: FeatFacts): string[] {
    const names = new Set<string>();
    for (const p of feat.prerequisites) {
        const clauses = p.split(/,\s*(?:or\s+)?|\s+or\s+/i);
        const abbreviated = p === 'Celebrity or Dandy' || / dedication$/i.test(p);
        for (const clause of clauses) {
            const match = /^(.+? dedication)\b/i.exec(clause.trim());
            if (match) names.add(match[1].replace(/^(?:the|a|an)\s+/i, ''));
            else if (abbreviated) names.add(clause.trim() + ' Dedication');
        }
    }
    return [...names];
}

export function getRequiredDedications(feat: FeatFacts): string[] {
    return feat.requiredDedications ?? indexed.get(feat) ?? explicitNames(feat);
}

/** Built once per loaded catalog. Use only declared membership, never a partial name or a class trait. */
export function indexDedications(feats: FeatFacts[]): void {
    const byName = new Map<string, FeatFacts>();
    const folders = new Map<string, string[]>();
    for (const f of feats) {
        // A reused definition can have a different folder or prerequisite chain in this catalog.
        indexed.delete(f);
        if (!f.traits.includes('archetype') && !f.traits.includes('dedication')) continue;
        byName.set(f.name.toLowerCase(), f);
        if (!f.archetypeFolder || !/ dedication$/i.test(f.name)) continue;
        const names = folders.get(f.archetypeFolder) ?? [];
        names.push(f.name);
        folders.set(f.archetypeFolder, names);
    }
    const requirements = (f: FeatFacts): string[] => {
        const known = indexed.get(f);
        if (known) return known;
        indexed.set(f, []); // break a malformed cycle
        const direct = explicitNames(f).map(name => byName.get(name.toLowerCase())?.name ?? name);
        const folder = f.archetypeFolder && folders.get(f.archetypeFolder);
        const names = direct.length ? direct : folder && folder.length === 1 ? folder
            : f.prerequisites.flatMap(p => {
                const parent = byName.get(p.toLowerCase());
                return parent ? requirements(parent) : [];
            });
        const unique = [...new Set(names)];
        indexed.set(f, unique);
        return unique;
    };
    for (const f of feats) {
        if (f.traits.includes('archetype') && !/ dedication$/i.test(f.name)) requirements(f);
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
