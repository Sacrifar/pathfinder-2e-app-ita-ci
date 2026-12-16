/**
 * Spellcasting granted by multiclass caster dedications (Wizard Dedication, Cleric Dedication, ...)
 * plus their Basic / Expert / Master Spellcasting feats.
 *
 * Pure functions: spell slots, tradition, key ability, proficiency and cantrip count are derived
 * from the character's feats and level (builder-mode invariant: nothing is stored or deleted).
 */

import type { Character, Proficiency } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { WITCH_PATRONS } from './witchPatron';
import { getActiveFeats } from './featSlotUsage';
import { getDedicationEidolon } from './summonerDedication';
import { getDedicationExemplarTradition } from './bloodlineSkills';
import { getClassNameById } from '../data/classMetadata';
import { isProjection } from './projectionMark';

type Tradition = 'arcane' | 'divine' | 'occult' | 'primal';
type Ability = 'int' | 'wis' | 'cha';

export interface DedicationSpellcastingConfig {
    archetype: string;
    tradition: Tradition | 'bloodline' | 'patron' | 'choice';
    type: 'prepared' | 'spontaneous';
    keyAbility: Ability | 'choice';
    /** With keyAbility 'choice': the two abilities to pick from (default Int / Cha); the higher score wins */
    keyChoices?: [Ability, Ability];
    /** Cantrips that can be prepared / known from the dedication */
    cantrips: number;
    /** The dedication itself grants no spellcasting: it starts with the Basic Spellcasting feat (Summoner) */
    fromBasic?: boolean;
    /** Feat slugs when they don't follow `<slug>-dedication` / `<tier>-<slug>-spellcasting` */
    feats?: { dedication: string; basic: string; expert: string; master: string };
    /**
     * With tradition 'choice': the traditions the dedication offers, read only from a pick that IS one of them (Eldritch
     * Researcher: its other pick is a skill, «occultism», which says nothing about the cantrip)
     */
    traditions?: Tradition[];
    /** «If you weren't already» trained in that tradition: a class that casts it keeps its own attribute */
    keepsClassAbility?: boolean;
}

const tierFeats = (dedication: string, suffix: string) => ({
    dedication,
    basic: `basic-${suffix}`,
    expert: `expert-${suffix}`,
    master: `master-${suffix}`,
});

/** Keyed by archetype slug (feat slugs: `<slug>-dedication`, `basic-<slug>-spellcasting`, ...) */
export const DEDICATION_SPELLCASTING: Record<string, DedicationSpellcastingConfig> = {
    wizard: { archetype: 'Wizard', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2 },
    cleric: { archetype: 'Cleric', tradition: 'divine', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    druid: { archetype: 'Druid', tradition: 'primal', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    animist: { archetype: 'Animist', tradition: 'divine', type: 'prepared', keyAbility: 'wis', cantrips: 2 },
    magus: { archetype: 'Magus', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2 },
    witch: { archetype: 'Witch', tradition: 'patron', type: 'prepared', keyAbility: 'int', cantrips: 1 },
    sorcerer: { archetype: 'Sorcerer', tradition: 'bloodline', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    bard: { archetype: 'Bard', tradition: 'occult', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    oracle: { archetype: 'Oracle', tradition: 'divine', type: 'spontaneous', keyAbility: 'cha', cantrips: 2 },
    psychic: { archetype: 'Psychic', tradition: 'occult', type: 'spontaneous', keyAbility: 'choice', cantrips: 1 },
    necromancer: { archetype: 'Necromancer', tradition: 'occult', type: 'prepared', keyAbility: 'int', cantrips: 2 },
    summoner: { archetype: 'Summoner', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, fromBasic: true },
    pactbreaker: { archetype: 'Infernal Pactbreaker', tradition: 'divine', type: 'prepared', keyAbility: 'int', cantrips: 2, feats: tierFeats('infernal-pactbreaker-dedication', 'pactbreaker-spellcasting') },
    prophet: { archetype: 'Prophet of Kalistrade', tradition: 'occult', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, feats: tierFeats('prophet-of-kalistrade-dedication', 'prophet-spellcasting') },
    rivethun: { archetype: 'Rivethun Involutionist', tradition: 'divine', type: 'spontaneous', keyAbility: 'wis', cantrips: 2, feats: tierFeats('rivethun-involutionist-dedication', 'rivethun-spellcasting') },
    // Basic Red Mantis Magic (World Guide): "Your key spellcasting ability for these spells is Charisma"
    'red-mantis': { archetype: 'Red Mantis', tradition: 'divine', type: 'prepared', keyAbility: 'cha', cantrips: 2, feats: tierFeats('red-mantis-assassin-dedication', 'red-mantis-magic') },
    cathartic: { archetype: 'Cathartic Mage', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 1, feats: tierFeats('cathartic-mage-dedication', 'cathartic-spellcasting') },
    'eldritch-archer': { archetype: 'Eldritch Archer', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 1 },
    // Spellshot (Gunslinger class archetype): spellbook + two prepared cantrips, arcane, Int; counts as Wizard Dedication, so its tiers are the Wizard spellcasting feats
    spellshot: { archetype: 'Spellshot', tradition: 'arcane', type: 'prepared', keyAbility: 'int', cantrips: 2, feats: tierFeats('spellshot-dedication', 'wizard-spellcasting') },
    // Hedge Mage: keepsake cantrips, prepared; tradition follows the skill picked in the dedication, key Int or Wis
    'hedge-mage': { archetype: 'Hedge Mage', tradition: 'choice', type: 'prepared', keyAbility: 'choice', keyChoices: ['int', 'wis'], cantrips: 2, feats: tierFeats('hedge-mage-dedication', 'hedge-mage-spellcasting') },
    // Bloodrager (Barbarian class archetype): repertoire of two arcane or divine cantrips (the Arcana/Religion pick of the Dedication
    // decides the tradition), Charisma; Rising / Surging / Exultant Blood Magic are the Basic / Expert / Master Spellcasting benefits
    bloodrager: { archetype: 'Bloodrager', tradition: 'choice', type: 'spontaneous', keyAbility: 'cha', cantrips: 2, feats: { dedication: 'bloodrager-dedication', basic: 'rising-blood-magic', expert: 'surging-blood-magic', master: 'exultant-blood-magic' } },
    'beast-gunner': { archetype: 'Beast Gunner', tradition: 'choice', type: 'spontaneous', keyAbility: 'choice', cantrips: 1 },
    // Eldritch Researcher (Pathfinder #164): «a single arcane or occult cantrip of your choice [...] Intelligence». No spellcasting
    // feats of its own. Last, so any other caster dedication keeps the main block
    'eldritch-researcher': { archetype: 'Eldritch Researcher', tradition: 'choice', traditions: ['arcane', 'occult'], type: 'spontaneous', keyAbility: 'int', cantrips: 1, keepsClassAbility: true },
};

/** Breadth feats (level 8): +1 slot of each rank except the two highest. Keyed by archetype slug: [feat slug, Foundry _id] */
export const ARCHETYPE_BREADTH_FEATS: Record<string, [string, string]> = {
    wizard: ['arcane-breadth', 'DwU6CmK4KsH8A3hu'],
    cleric: ['divine-breadth', 'XRIWWrXfghsQce4S'],
    druid: ['primal-breadth', 'niKCBA11zzgGT1PU'],
    bard: ['occult-breadth', 'Yvxr1Q2TslWiKqqi'],
    oracle: ['mysterious-breadth', 'y4Cws9vZj3Bf9uqH'],
    sorcerer: ['bloodline-breadth', 'UfuYHdozZD586RWd'],
    witch: ['patron\'s-breadth', 'Wz0LLKjEi8GfKloV'],
};

const BLOODLINE_TRADITIONS: Array<[string, Tradition]> = [
    ['aberrant', 'occult'], ['aesir', 'divine'], ['angelic', 'divine'], ['demonic', 'divine'], ['diabolic', 'divine'],
    ['draconic', 'arcane'], ['elemental', 'primal'], ['fey', 'primal'], ['genie', 'arcane'], ['hag', 'occult'],
    ['harrow', 'occult'], ['imperial', 'arcane'], ['nymph', 'primal'], ['phoenix', 'primal'], ['psychopomp', 'divine'],
    ['shadow', 'occult'], ['undead', 'divine'], ['wyrmblessed', 'divine'],
];

/** [rank, min character level]: one slot of that rank per tier */
const BASIC_SLOTS: Array<[number, number]> = [[1, 1], [2, 6], [3, 8]];
const EXPERT_SLOTS: Array<[number, number]> = [[4, 12], [5, 14], [6, 16]];
const MASTER_SLOTS: Array<[number, number]> = [[7, 18], [8, 20]];

export interface DedicationSpellcasting {
    archetype: string;
    archetypeSlug: string;
    tradition: Tradition;
    type: 'prepared' | 'spontaneous';
    keyAbility: 'int' | 'wis' | 'cha';
    proficiency: Proficiency;
    /** rank -> number of slots granted (1 per rank, 2 with the archetype's Breadth feat except for the two highest) */
    slots: Record<number, number>;
    cantrips: number;
    /** Signature spells granted by the basic / expert / master benefits (repertoire casters only) */
    signatureSpells: number;
}

/** Character level at which each tier's signature spell is granted (Player Core: 6th, 12th, 18th) */
const SIGNATURE_TIER_LEVELS = { basic: 6, expert: 12, master: 18 } as const;

/** Pure: signature spells from the owned tiers at a character level (0 for prepared casters: no repertoire). */
export function computeArchetypeSignatures(
    level: number,
    tiers: { basic: boolean; expert: boolean; master: boolean },
    type: 'prepared' | 'spontaneous'
): number {
    if (type !== 'spontaneous') return 0;
    return (['basic', 'expert', 'master'] as const)
        .filter(t => tiers[t] && level >= SIGNATURE_TIER_LEVELS[t]).length;
}

/** Resolve a stored featId (slug or Foundry _id) to a feat slug. */
function resolveSlug(featId: string): string {
    const found = getFeatById(featId);
    return found ? found.id : featId;
}

/** Pure computation (used by tests): slots for the owned tiers at a character level. */
export function computeArchetypeSlots(
    level: number,
    tiers: { basic: boolean; expert: boolean; master: boolean },
    breadth = false
): Record<number, number> {
    const slots: Record<number, number> = {};
    const add = (list: Array<[number, number]>) => {
        for (const [rank, minLevel] of list) {
            if (level >= minLevel) slots[rank] = 1;
        }
    };
    if (tiers.basic) add(BASIC_SLOTS);
    if (tiers.expert) add(EXPERT_SLOTS);
    if (tiers.master) add(MASTER_SLOTS);
    if (breadth) {
        // Breadth: +1 for each rank other than the two highest archetype slots
        const ranks = Object.keys(slots).map(Number).sort((a, b) => b - a);
        for (const r of ranks.slice(2)) slots[r] += 1;
    }
    return slots;
}

/** Attribute of the spellcasting class (first, or second with Dual Class) that already casts this tradition */
function classAbilityFor(character: Character, tradition: Tradition): Ability | undefined {
    const own = [
        character.classId && isSpellcasterClass(character.classId) ? character.spellcasting : undefined,
        character.variantRules?.dualClass ? character.secondarySpellcasting : undefined,
    ].find(sc => sc?.tradition === tradition);
    return own?.keyAbility as Ability | undefined;
}

function choiceStrings(character: Character, rawIds: string[]): string[] {
    const out: string[] = [];
    for (const f of getActiveFeats(character)) {
        if (rawIds.includes(f.featId)) {
            // `filter`: a box picked before the earlier ones leaves holes in `choices`
            if (f.choices) out.push(...f.choices.filter(c => c != null).map(c => String(c).toLowerCase()));
            if (f.choiceMap) out.push(...Object.values(f.choiceMap).map(c => String(c).toLowerCase()));
        }
    }
    return out;
}

// Read the stored choice directly: the projection builder itself depends on dedication casting via prepared slots.
function tricksterPsychicKey(c: Character) {
    if (c.eldritchTricksterArchetype !== 'psychic' || isProjection(c) || getClassNameById(c.classId) !== 'Rogue') return undefined;
    const spec = c.classSpecializationId;
    if ((Array.isArray(spec) ? spec[0] : spec) !== 'racket_eldritch_trickster') return undefined;
    return c.abilityBoosts?.class;
}

/**
 * All spellcasting entries granted by the character's caster dedications (table order). A character's own
 * spellcasting class takes precedence, so callers pass its archetype name as `excludeArchetype`.
 */
export function getDedicationSpellcastingList(character: Character, excludeArchetype?: string): DedicationSpellcasting[] {
    const feats = getActiveFeats(character).filter(f => f.level <= (character.level || 1));
    if (feats.length === 0) return [];
    const bySlug = new Map<string, string[]>();
    for (const f of feats) {
        const slug = resolveSlug(f.featId);
        const list = bySlug.get(slug) || [];
        list.push(f.featId);
        bySlug.set(slug, list);
    }

    const result: DedicationSpellcasting[] = [];
    for (const [archSlug, cfg] of Object.entries(DEDICATION_SPELLCASTING)) {
        if (excludeArchetype && cfg.archetype === excludeArchetype) continue;
        const names = cfg.feats ?? tierFeats(`${archSlug}-dedication`, `${archSlug}-spellcasting`);
        const dedIds = bySlug.get(names.dedication);
        if (!dedIds) continue;
        if (cfg.fromBasic && !bySlug.has(names.basic)) continue;

        let tradition: Tradition;
        if (cfg.tradition === 'bloodline') {
            tradition = 'arcane';
            for (const c of choiceStrings(character, dedIds)) {
                const norm = c.replace('celestial', 'angelic'); // legacy Celestial bloodline -> Angelic (divine)
                const hit = BLOODLINE_TRADITIONS.find(([k]) => norm.includes(k));
                if (!hit) continue;
                tradition = hit[1];
                // Draconic: the tradition is the exemplar's (arcane until chosen)
                const entry = hit[0] === 'draconic' ? feats.find(f => dedIds.includes(f.featId)) : undefined;
                if (entry) tradition = (getDedicationExemplarTradition(character, entry) as Tradition | undefined) ?? tradition;
                break;
            }
        } else if (cfg.tradition === 'patron') {
            tradition = 'arcane';
            for (const c of choiceStrings(character, dedIds)) {
                const hit = Object.values(WITCH_PATRONS).find(p => c.includes(p.id) || c.includes(p.name.toLowerCase()));
                if (hit) { tradition = hit.tradition; break; }
            }
        } else if (cfg.traditions) {
            const picked = choiceStrings(character, dedIds).find((c): c is Tradition => (cfg.traditions as string[]).includes(c));
            tradition = picked ?? cfg.traditions[0];
        } else if (cfg.tradition === 'choice') {
            // Tradition picked with the dedication (eidolon / emotion / chosen list); arcane until chosen
            tradition = 'arcane';
            const SKILL_TRADITION: Record<string, Tradition> = { arcana: 'arcane', nature: 'primal', occultism: 'occult', religion: 'divine' }; // Hedge Mage
            const pick = choiceStrings(character, dedIds).map(c => (['arcane', 'divine', 'occult', 'primal'] as Tradition[]).find(t => c.includes(t)) ?? SKILL_TRADITION[c]).find(Boolean);
            if (pick) tradition = pick;
            // Summoner: «spells of your eidolon's tradition», from the type picked on the dedication (its skill picks are not a tradition)
            if (archSlug === 'summoner') tradition = getDedicationEidolon(character)?.tradition ?? tradition;
        } else {
            tradition = cfg.tradition;
        }

        let keyAbility: 'int' | 'wis' | 'cha';
        if (cfg.keyAbility === 'choice') {
            // Psychic / Beast Gunner: the ability used to qualify (Int or Cha)
            const [a, b] = cfg.keyChoices ?? ['int', 'cha'];
            // A Trickster choosing a mental key also chose how to qualify for Psychic Dedication.
            const chosen = archSlug === 'psychic' ? tricksterPsychicKey(character) : undefined;
            keyAbility = chosen === a || chosen === b ? chosen
                : (character.abilityScores?.[b] ?? 10) > (character.abilityScores?.[a] ?? 10) ? b : a;
        } else {
            keyAbility = cfg.keyAbility;
        }
        if (cfg.keepsClassAbility) keyAbility = classAbilityFor(character, tradition) ?? keyAbility;

        const tiers = {
            basic: bySlug.has(names.basic),
            expert: bySlug.has(names.expert),
            master: bySlug.has(names.master),
        };
        const breadthIds = ARCHETYPE_BREADTH_FEATS[archSlug];
        const hasBreadth = (_slug: string) => !!breadthIds && (bySlug.has(breadthIds[0]) || feats.some(f => f.featId === breadthIds[1]));
        const proficiency: Proficiency = tiers.master ? 'master' : tiers.expert ? 'expert' : 'trained';

        result.push({
            archetype: cfg.archetype,
            archetypeSlug: archSlug,
            tradition,
            type: cfg.type,
            keyAbility,
            proficiency,
            slots: computeArchetypeSlots(character.level || 1, tiers, hasBreadth(archSlug)),
            cantrips: cfg.cantrips,
            signatureSpells: computeArchetypeSignatures(character.level || 1, tiers, cfg.type),
        });
    }
    return result;
}

/** The first caster dedication entry, if any (see getDedicationSpellcastingList for all of them). */
export function getDedicationSpellcasting(character: Character, excludeArchetype?: string): DedicationSpellcasting | null {
    return getDedicationSpellcastingList(character, excludeArchetype)[0] ?? null;
}
