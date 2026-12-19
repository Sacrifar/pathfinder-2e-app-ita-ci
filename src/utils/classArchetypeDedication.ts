/**
 * Class archetypes (Foundry class features with the tag `class-archetype`: Avenger, Battle Creed, Bloodrager, Palatine
 * Detective, Vindicator, Warrior of Legend, Way of the Spellshot, Light Mortar Innovation...) each carry a GrantItem to
 * their own Dedication, gated by `self:level >= 2`. User decision 2026-11-08 (D2): the Dedication is granted
 * automatically at level 2 in the class-feat slot and LOCKED (the player can't swap it); the rest of the Dedication
 * restrictions are warnings, not blocks (D3, see prereqValidator).
 *
 * The list of class archetypes and the Dedication each one grants are read from the class feature data. Only "how does
 * the character have this class archetype" needs code: a specialization with the same name as the class feature, an
 * alias (Palatine Detective = the Esoterica methodology) or a dedicated detector (Avenger, Vindicator, Warrior of Legend).
 * Class archetypes that the builder cannot pick yet (Elemental Magic, Flexible Spell Preparation, Runelord,
 * Wellspring Magic) are listed with `selectable: false` and never matched.
 *
 * `ensureClassArchetypeDedication` runs in every recalculation: it adds the entry when the character has the class
 * archetype (and level >= 2), replacing a feat already picked in the 2nd-level class slot, and drops it only when the
 * class archetype goes away (a lower level keeps it: builder mode, recalculation ignores effects above the level).
 */
import type { Character, CharacterFeat } from '../types/character';
import { loadClassFeatures } from '../data/classFeatures';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { resolveGrantedFeat } from './originGrants';
import { featAliases, grantsLeavingWith, withGrantParent } from './grantOwnership';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { isAvenger, AVENGER_DEDICATION_GRANT } from './rogueAvenger';
import { isVindicator } from './rangerHuntersEdge';
import { getWarriorOfLegendType, WARRIOR_OF_LEGEND_DEDICATION_GRANT } from './fighterWarriorOfLegend';
import { classViews } from './classFeatureOf';

export interface ClassArchetypeDedication {
    /** Class feature _id and name (e.g. "Avenger"). */
    featureId: string;
    featureName: string;
    className: string;
    classId: string;
    /** Dedication feat (slug id) and level it is granted at (always 2 in the data). */
    dedicationId: string;
    dedicationName: string;
    grantedAtLevel: number;
    /** `grantedBy` written on the granted entry (legacy ids kept for sheets saved before the generic step). */
    grantId: string;
    /** False for class archetypes the builder has no way to choose yet. */
    selectable: boolean;
    hasClassArchetype: (character: Character) => boolean;
}

/** `grantedBy` values written before the generic step existed (the sheets already saved carry them). */
const LEGACY_GRANT_IDS: Record<string, string> = {
    'Avenger': AVENGER_DEDICATION_GRANT,
    'Warrior of Legend': WARRIOR_OF_LEGEND_DEDICATION_GRANT,
    'Vindicator': 'edge:vindication:dedication',
};

/** Class archetypes whose specialization does not carry the name of the class feature. */
const SPECIALIZATION_ALIAS: Record<string, string> = {
    'Palatine Detective': 'method_esoterica', // Investigator: the Esoterica methodology IS the class archetype
};

/** Class archetypes detected from their own character field instead of a specialization id. */
const CUSTOM_DETECTORS: Record<string, (c: Character) => boolean> = {
    'Avenger': isAvenger,
    'Vindicator': isVindicator,
    'Warrior of Legend': c => !!getWarriorOfLegendType(c),
};

/** Class features whose Foundry data lists no class trait (the archetype options of the Wizard and the Sorcerer). */
const CLASS_FALLBACK: Record<string, string> = {
    'Elemental Magic': 'Wizard', 'Flexible Spell Preparation': 'Wizard', 'Wellspring Magic': 'Sorcerer',
};

const slugify = (name: string): string => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const GRANT_PREFIX = 'class-archetype:';

function selectedSpecIds(character: Character): string[] {
    const raw = character.classSpecializationId as string | string[] | undefined;
    return Array.isArray(raw) ? raw : raw ? [raw] : [];
}

let cache: ClassArchetypeDedication[] | null = null;
let cacheSource: unknown = null;

/** The class archetypes of the data with the Dedication each one grants. */
export function getClassArchetypeDedications(): ClassArchetypeDedication[] {
    const features = loadClassFeatures();
    if (cache && cacheSource === features) return cache;
    const feats = getFeats();
    const list: ClassArchetypeDedication[] = [];
    const seen = new Set<string>();
    for (const feature of features.values()) {
        if (seen.has(feature.id)) continue; // the loader indexes each feature under more than one key
        seen.add(feature.id);
        if (!(feature.otherTags ?? []).includes('class-archetype')) continue;
        const grant = (feature.rules ?? []).find(r => r.key === 'GrantItem' && /\.feats-srd\.Item\..+ Dedication$/.test(r.uuid ?? ''));
        if (!grant?.uuid) continue;
        const dedicationName = grant.uuid.split('.Item.')[1];
        const dedication = feats.find(f => f.name === dedicationName);
        const classLower = (feature.traits ?? [])[0] ?? '';
        const className = CLASS_FALLBACK[feature.name] ?? (classLower.charAt(0).toUpperCase() + classLower.slice(1));
        const classId = getClassIdByName(className);
        if (!dedication || !classId) continue;
        const gate = (grant.predicate ?? []).map(p => (p as { gte?: [string, number] }).gte).find(g => g?.[0] === 'self:level');
        const specId = SPECIALIZATION_ALIAS[feature.name]
            ?? getSpecializationsForClass(classId).flatMap(t => t.options).find(o => o.name.toLowerCase() === feature.name.toLowerCase())?.id;
        const custom = CUSTOM_DETECTORS[feature.name];
        const hasClassArchetype = custom
            ?? (specId ? (c: Character) => c.classId === classId && selectedSpecIds(c).includes(specId) : () => false);
        list.push({
            featureId: feature.id, featureName: feature.name, className, classId,
            dedicationId: dedication.id, dedicationName, grantedAtLevel: gate?.[1] ?? 2,
            grantId: LEGACY_GRANT_IDS[feature.name] ?? `${GRANT_PREFIX}${slugify(feature.name)}:dedication`,
            selectable: !!custom || !!specId,
            hasClassArchetype: c => c.classId === classId && hasClassArchetype(c),
        });
    }
    cache = list.sort((a, b) => a.featureName.localeCompare(b.featureName));
    cacheSource = features;
    return cache;
}

/** True when `grantedBy` marks a Dedication granted by a class archetype (locked in the planner). */
export function isClassArchetypeDedicationGrant(grantedBy: string | undefined): boolean {
    if (!grantedBy) return false;
    return grantedBy.startsWith(GRANT_PREFIX) || Object.values(LEGACY_GRANT_IDS).includes(grantedBy);
}

/** The class archetype the character has, if any (the builder allows one). */
export function getCharacterClassArchetype(character: Character): ClassArchetypeDedication | undefined {
    return getClassArchetypeDedications().find(e => e.selectable && e.hasClassArchetype(character));
}

/** Pure: the same object comes back when nothing changes. */
export function ensureClassArchetypeDedication(character: Character): Character {
    const feats = character.feats || [];
    // Dual Class: the second class's class archetype too, on its view; its Dedication takes the second class's 2nd-level slot
    const views = classViews(character);
    const wanted = getClassArchetypeDedications().filter(e => e.selectable && views.some(view => e.hasClassArchetype(view)));
    const slotOf = (e: ClassArchetypeDedication): 'class' | 'secondClass' => e.hasClassArchetype(character) ? 'class' : 'secondClass';
    const wantedGrants = new Set(wanted.map(e => e.grantId));
    let next = feats;
    for (const grant of feats.filter(f => isClassArchetypeDedicationGrant(f.grantedBy) && !wantedGrants.has(f.grantedBy!))) {
        next = alignDedicationGrants(next, grant, false).filter(f => f !== grant);
    }
    for (const e of wanted) {
        if ((character.level || 1) < e.grantedAtLevel) continue;
        const loaded = getFeatById(e.dedicationId);
        const same = (id: string) => id === e.dedicationId || (!!loaded?.rawId && id === loaded.rawId);
        const grantedEntry = next.find(f => f.grantedBy === e.grantId);
        if (grantedEntry) {
            // A hand-picked copy of the same Dedication (the Pathbuilder import adds its own after the grant exists) would
            // be a duplicate: the granted, locked entry is the only one kept, and it inherits the copy's choices.
            const copies = next.filter(f => f !== grantedEntry && !f.grantedBy && f.level <= e.grantedAtLevel && same(f.featId));
            if (copies.length) {
                const withChoices = copies.find(f => f.choices?.length || (f.choiceMap && Object.keys(f.choiceMap).length));
                const kept = withChoices && !grantedEntry.choices?.length
                    ? { ...grantedEntry, choices: withChoices.choices, ...(withChoices.choiceMap ? { choiceMap: withChoices.choiceMap } : {}) }
                    : grantedEntry;
                next = next.filter(f => !copies.includes(f)).map(f => f === grantedEntry ? kept : f);
            }
            continue;
        }
        // The same Dedication already taken by hand (slug or Foundry id) is left as it is: no duplicate
        if (next.some(f => f.level <= e.grantedAtLevel && same(f.featId))) continue;
        const slotType = slotOf(e);
        if (e.grantId === AVENGER_DEDICATION_GRANT && slotType === 'class') {
            next = [...next, { featId: e.dedicationId, level: e.grantedAtLevel, source: 'bonus', slotType: 'archetype', grantedBy: e.grantId }];
            continue;
        }
        const later = next.filter(f => !f.grantedBy && same(f.featId) && f.level > e.grantedAtLevel)
            .sort((a, b) => a.level - b.level)[0];
        const entry: CharacterFeat = {
            featId: e.dedicationId, level: e.grantedAtLevel, source: 'class', slotType, grantedBy: e.grantId,
            choices: later?.choices?.slice() ?? [], ...(later?.choiceMap && { choiceMap: { ...later.choiceMap } }),
        };
        // The feat already picked in the 2nd-level class slot (of the class with the archetype) is replaced (changing a choice replaces the entry)
        const taken = next.findIndex(f => f.level === e.grantedAtLevel && !f.grantedBy && !f.customSlot
            && (slotType === 'secondClass' ? f.slotType === 'secondClass' : (f.slotType === 'class' || (!f.slotType && f.source === 'class'))));
        if (taken >= 0 && later) {
            // Old saves spent both slots. Move the player's whole choice, including its bonus feats.
            const old = next[taken];
            const destination = later.slotType ?? later.source;
            const def = getFeatById(old.featId);
            if (destination !== slotType || !def || def.level > later.level) {
                // Incompatible slot or unknown feat: retain both picks for manual correction.
                next = [...next, entry];
                continue;
            }
            const children = grantsLeavingWith(next, [old]);
            const dedicationChildren = grantsLeavingWith(next, [later]);
            next = next.map(f => {
                if (f === old) return later.planChoiceId ? { ...entry, planChoiceId: later.planChoiceId } : entry;
                if (f === later) return { ...old, level: later.level, slotType, customSlot: later.customSlot };
                if (dedicationChildren.includes(f) && f.level === later.level) return { ...f, level: entry.level };
                return children.includes(f) && f.level === old.level ? { ...f, level: later.level } : f;
            });
        } else {
            next = taken >= 0 ? next.map((f, i) => i === taken ? entry : f) : [...next, entry];
        }
    }
    // Both picks can remain in the plan, including on saves already migrated by an older version.
    for (const grant of next.filter(f => isClassArchetypeDedicationGrant(f.grantedBy))) {
        next = alignDedicationGrants(next, grant, true);
    }
    next = dropOrphanDedicationGrants(addUnconditionalDedicationGrants(next, wanted, character.level || 1));
    // Also repair saves already holding both entries. Release the pick and its own
    // grants automatically when the archetype goes away or the slot changes.
    const locked = next.filter(f => isClassArchetypeDedicationGrant(f.grantedBy));
    if (locked.length || next.some(f => f.dedicationSlotConflict)) {
        const displaced = next.filter(f => !f.grantedBy && !f.customSlot && f.source !== 'bonus'
            && locked.some(g => g.level === f.level && (g.slotType ?? g.source) === (f.slotType ?? f.source)));
        const suspended = new Set(displaced.length ? [...displaced, ...grantsLeavingWith(next, displaced)] : []);
        next = next.map(f => {
            if (suspended.has(f) === !!f.dedicationSlotConflict) return f;
            if (suspended.has(f)) return { ...f, dedicationSlotConflict: true };
            const restored = { ...f };
            delete restored.dedicationSlotConflict;
            return restored;
        });
    }
    const same = next.length === feats.length && next.every((f, i) => f === feats[i]);
    return same ? character : { ...character, feats: next };
}

/** Keep the manual pick intact. Its grants follow the earlier locked copy until the doctrine changes. */
function alignDedicationGrants(feats: CharacterFeat[], grant: CharacterFeat, keepGrant: boolean): CharacterFeat[] {
    const ids = featAliases(grant.featId);
    const manual = feats.filter(f => !f.grantedBy && ids.includes(f.featId) && f.level > grant.level)
        .sort((a, b) => a.level - b.level)[0];
    if (!manual) return feats;
    const [from, to] = keepGrant ? [manual, grant] : [grant, manual];
    const direct = (f: CharacterFeat) => !!f.grantedBy && ids.includes(f.grantedBy);
    if (!feats.some(f => direct(f) && f.level === from.level)) return feats;
    const children = grantsLeavingWith(feats, [from]).filter(f => f.level === from.level);
    if (!children.length) return feats;
    const key = to.planChoiceId ?? to.grantedBy ?? `${to.featId}:${to.source}:${to.level}:${feats.indexOf(to)}`;
    return feats.map(f => {
        if (f === to && !to.planChoiceId) return { ...to, planChoiceId: key };
        if (!children.includes(f)) return f;
        if (!direct(f)) return { ...f, level: to.level, slotType: to.slotType };
        return withGrantParent(f, { grantedBy: grant.featId, level: to.level, slotType: to.slotType, choiceParentId: key });
    });
}

/**
 * A granted Dedication whose feat GrantItem needs no answer (Seneschal Witch Dedication -> Witch's Charge) gives that feat
 * as soon as the Dedication is there: the planner only applies a Dedication's grants when one of its choices is answered,
 * and this one has none. Dedications with a ChoiceSet (Battle Harbinger) keep granting through the planner. The feat is a
 * free row (source 'bonus', no slot), tagged grantedBy = the Dedication slug so `dropOrphanDedicationGrants` removes it
 * with the Dedication. Only a copy already owned at the grant level can cover it.
 */
function addUnconditionalDedicationGrants(feats: CharacterFeat[], wanted: ClassArchetypeDedication[], level: number): CharacterFeat[] {
    let next = feats;
    for (const e of wanted) {
        if (level < e.grantedAtLevel) continue;
        const entry = next.find(f => f.grantedBy === e.grantId);
        const dedication = getFeatById(e.dedicationId);
        if (!entry || !dedication || parseFeatChoices(dedication).length > 0) continue;
        for (const grant of parseGrantedItems(dedication)) {
            if (grant.type !== 'feat' || grant.predicate !== undefined) continue;
            const granted = resolveGrantedFeat(grant.uuid);
            if (!granted || next.some(f => f.level <= entry.level && (f.featId === granted.id || f.featId === granted.rawId))) continue;
            next = [...next, { featId: granted.id, level: entry.level, source: 'bonus' as const, grantedBy: dedication.id }];
        }
    }
    return next;
}

/**
 * Bonus feats granted by a class archetype Dedication (Battle Harbinger Dedication -> Toughness...) are tagged
 * grantedBy = the Dedication id. When the Dedication goes away (the player changes doctrine) they must go with it,
 * and so must the feats those feats granted in turn; sheets saved with such an orphan are cleaned too. A Dedication
 * the player took by hand (any copy still in `feats`) keeps its grants.
 */
function dropOrphanDedicationGrants(feats: CharacterFeat[]): CharacterFeat[] {
    let next = feats;
    for (const e of getClassArchetypeDedications()) {
        const loaded = getFeatById(e.dedicationId);
        const ids = [e.dedicationId, loaded?.rawId].filter((x): x is string => !!x);
        if (next.some(f => ids.includes(f.featId))) continue;
        let removed = ids;
        while (removed.length) {
            const orphans = next.filter(f => f.source === 'bonus' && !!f.grantedBy && removed.includes(f.grantedBy));
            if (!orphans.length) break;
            next = next.filter(f => !orphans.includes(f));
            removed = orphans.flatMap(f => {
                const l = getFeatById(f.featId);
                return [f.featId, l?.id, l?.rawId].filter((x): x is string => !!x);
            });
        }
    }
    return next;
}
