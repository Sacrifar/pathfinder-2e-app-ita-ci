/**
 * Degree-of-success adjustments on saving throws granted by class features.
 *
 * Most class features that raise a save to master upgrade a success
 * to a critical success on that save (Juggernaut, Evasion, Resolve family, Spell-Tempered
 * Body, Twin Juggernauts, ...). Legendary ("Greater ...") versions also turn a critical
 * failure into a failure and halve damage on a failure against damaging effects.
 * Rogue Resilience (level 9) and the conditional Bravery / Mental Wards (level 3) are special cases.
 *
 * Computed from the class save progression (never from feat/ancestry rank boosts such as
 * Canny Acumen, which do not carry the upgrade), so it follows the character level freely.
 * With Dual Class the features of both classes count, each computed on its own class's view (classFeatureOf.ts).
 */
import type { Character } from '../types/character';
import {
    getSavingThrowAtLevel,
    getMonkPathToPerfectionRank,
    DEFAULT_MONK_PATH_TO_PERFECTION,
} from '../data/classProgressions';
import { getClassIdByName } from '../data/classSpecializations';
import { getDivineHealthSaveUpgrade } from './championFeatEffects';
import { isPhysicalMutagenActive, getMutagenTier } from './alchemistPhysicalMutagens';
import type { DegreeAdjustmentRule } from './degreeOfSuccess';
import { localizeSourceName } from './sourceNameLabel';
import { classViews } from './classFeatureOf';
import { isBattleCreed } from './clericBattleCreed';

export type SaveType = 'fortitude' | 'reflex' | 'will';

export interface ConditionalUpgrade {
    /** Condition under which a success becomes a critical success */
    condition: 'fear' | 'undead-mental' | 'damaging-armor' | 'disease-poison';
    source: string;
    /** Anche il fallimento critico diventa fallimento quando la condizione e' attiva (Divine Health + Sacred Body) */
    criticalFailureToFailure?: boolean;
}

export interface SaveDegreeAdjustment {
    successToCriticalSuccess: boolean;
    criticalFailureToFailure: boolean;
    halfDamageOnFailure: boolean;
    conditional: ConditionalUpgrade[];
    /** Feature names (English) giving the unconditional upgrade, for tooltips */
    sources: string[];
}

export type SaveDegreeAdjustments = Record<SaveType, SaveDegreeAdjustment>;

const SAVES: SaveType[] = ['fortitude', 'reflex', 'will'];

const MASTER = 3;
const LEGENDARY = 4;

function emptyAdjustment(): SaveDegreeAdjustment {
    return {
        successToCriticalSuccess: false,
        criticalFailureToFailure: false,
        halfDamageOnFailure: false,
        conditional: [],
        sources: [],
    };
}

/** Name of the class feature that grants the upgrade, by class and save (English names for tooltips). */
const FEATURE_NAMES: Record<string, Partial<Record<SaveType, string>>> = {
    magus: { fortitude: 'Spell-Tempered Body', will: 'Twofold Will' },
    summoner: { fortitude: 'Twin Juggernauts', will: 'Shared Resolve' },
    barbarian: { fortitude: 'Juggernaut', will: 'Indomitable Will' },
    rogue: { fortitude: 'Rogue Resilience', reflex: 'Evasive Reflexes', will: 'Agile Mind' },
    fighter: { fortitude: 'Battle Hardened', reflex: 'Tempered Reflexes' },
    animist: { will: 'Master of Mind and Spirit' },
    bard: { will: "Performer's Heart" },
    cleric: { fortitude: 'Fifth Doctrine (Warpriest)', will: 'Resolute Faith' },
    gunslinger: { fortitude: 'Lead Constitution', reflex: 'Blast Dodger' },
    investigator: { reflex: 'Savvy Reflexes', will: 'Dogged Will' },
    oracle: { will: 'Mysterious Resolve' },
    ranger: { fortitude: "Warden's Endurance", reflex: 'Natural Reflexes' },
    sorcerer: { will: 'Majestic Will' },
    swashbuckler: { reflex: 'Confident Evasion', will: 'Reinforced Ego' },
    witch: { will: 'Will of the Pupil' },
    monk: { fortitude: 'Path to Perfection', reflex: 'Path to Perfection', will: 'Path to Perfection' },
    necromancer: { fortitude: 'Unnatural Fortitude' },
    guardian: { fortitude: 'Battle Hardened', will: 'Unyielding Resolve' },
    inventor: { fortitude: "Anvil's Hardness", will: 'Churning Mind' },
    psychic: { will: 'Walls of Will' },
    thaumaturge: { fortitude: 'Earned Resilience', will: 'Disciplined Mind' },
    exemplar: { fortitude: 'Mortality Reforged', will: 'Unassailable Soul' },
    druid: { will: 'Wild Willpower' },
    champion: { fortitude: 'Sacred Body', will: 'Divine Will' },
    kineticist: { fortitude: 'Kinetic Durability', reflex: 'Kinetic Quickness' },
    commander: { will: 'Commanding Will', reflex: 'Battlefield Intuition' },
    alchemist: { fortitude: 'Chemical Hardiness', reflex: 'Explosion Dodger' },
    runesmith: { fortitude: 'Forged Endurance' },
    wizard: { will: 'Prodigious Will' },
};

function className(character: Character): string {
    const id = character.classId;
    if (!id) return '';
    for (const n of Object.keys(FEATURE_NAMES)) {
        if (getClassIdByName(n) === id) return n;
    }
    return '';
}

function classSaveRank(character: Character, save: SaveType): number {
    const classId = character.classId;
    if (!classId) return 0;
    const level = character.level || 1;
    const cls = className(character);
    if (cls === 'monk') {
        const choices = character.monkPathToPerfection?.length ? character.monkPathToPerfection : DEFAULT_MONK_PATH_TO_PERFECTION;
        return getMonkPathToPerfectionRank(level, save, choices);
    }
    return getSavingThrowAtLevel(classId, save, level, character.classSpecializationId as string | undefined);
}

function emptyAdjustments(): SaveDegreeAdjustments {
    return { fortitude: emptyAdjustment(), reflex: emptyAdjustment(), will: emptyAdjustment() };
}

/** Two classes' adjustments of a save: an upgrade from either class applies; sources and conditional upgrades without repeats. */
function mergeAdjustment(a: SaveDegreeAdjustment, b: SaveDegreeAdjustment): SaveDegreeAdjustment {
    return {
        successToCriticalSuccess: a.successToCriticalSuccess || b.successToCriticalSuccess,
        criticalFailureToFailure: a.criticalFailureToFailure || b.criticalFailureToFailure,
        halfDamageOnFailure: a.halfDamageOnFailure || b.halfDamageOnFailure,
        conditional: [...a.conditional, ...b.conditional.filter(c => !a.conditional.some(x => x.condition === c.condition && x.source === c.source))],
        sources: [...a.sources, ...b.sources.filter(s => !a.sources.includes(s))],
    };
}

/**
 * Degree adjustments of the character's saves: the class features of each of its classes (Dual Class, Gamemastery Guide p. 192: «add
 * everything from each class [...] class features»; each class on its own view, classFeatureOf.ts), then the items (Juggernaut Mutagen).
 */
export function getSaveDegreeAdjustments(character: Character): SaveDegreeAdjustments {
    let result = emptyAdjustments();
    for (const view of classViews(character)) {
        const own = classSaveAdjustments(view);
        result = { fortitude: mergeAdjustment(result.fortitude, own.fortitude), reflex: mergeAdjustment(result.reflex, own.reflex), will: mergeAdjustment(result.will, own.will) };
    }
    // Juggernaut Mutagen (greater: success -> critical success; major: also critical failure -> failure) on Fortitude
    if (isPhysicalMutagenActive(character, 'juggernaut')) {
        const tier = getMutagenTier(character).tier;
        if (tier === 'greater' || tier === 'major') {
            result.fortitude.successToCriticalSuccess = true;
            // Name of the item as the equipment list has it (the Italian name exists per quality): Juggernaut Mutagen (Greater)
            result.fortitude.sources.push(`Juggernaut Mutagen (${tier === 'major' ? 'Major' : 'Greater'})`);
        }
        if (tier === 'major') result.fortitude.criticalFailureToFailure = true;
    }
    return result;
}

/** The adjustments one class gives (the character as that class sees it): its save progression and its special features. */
function classSaveAdjustments(character: Character): SaveDegreeAdjustments {
    const result = emptyAdjustments();
    if (!character.classId) return result;

    const level = character.level || 1;
    const cls = className(character);
    const creed = cls === 'cleric' && isBattleCreed(character);

    for (const save of SAVES) {
        const rank = classSaveRank(character, save);
        const adj = result[save];
        // True Creed replaces Resolute Faith and only grants master proficiency (Divine Mysteries p. 274).
        if (rank >= MASTER && !(creed && save === 'will')) {
            adj.successToCriticalSuccess = true;
            adj.sources.push(creed && save === 'fortitude' ? 'Major Creed' : FEATURE_NAMES[cls]?.[save] ?? 'Class feature');
        }
        if (rank >= LEGENDARY) {
            if (cls === 'thaumaturge' && save === 'will') adj.sources[adj.sources.length - 1] = 'Perfected Mind';
            adj.criticalFailureToFailure = true;
            adj.halfDamageOnFailure = true;
            if (cls === 'psychic' && save === 'will') adj.sources.push('Fortress of Will');
        }
    }

    // Rogue Resilience: Fortitude becomes expert at 9 and successes become critical successes
    if (cls === 'rogue' && level >= 9 && !result.fortitude.successToCriticalSuccess) {
        result.fortitude.successToCriticalSuccess = true;
        result.fortitude.sources.push('Rogue Resilience');
    }
    // Fighter Bravery (level 3): Will success vs fear -> critical success
    if (cls === 'fighter' && level >= 3) {
        result.will.conditional.push({ condition: 'fear', source: 'Bravery' });
    }
    // Necromancer Mental Wards (level 3): Will success vs mental/possession from undead or haunts
    if (cls === 'necromancer' && level >= 3) {
        result.will.conditional.push({ condition: 'undead-mental', source: 'Mental Wards' });
    }
    // Guardian Mastery (level 19): Reflex vs a damaging effect, wearing armor: success -> critical success
    // (the player may also add the armor's item bonus to AC instead of Dexterity: manual, see the tooltip)
    if (cls === 'guardian' && level >= 19) {
        result.reflex.conditional.push({ condition: 'damaging-armor', source: 'Guardian Mastery' });
    }
    // Champion Divine Health (2): successo -> critico contro malattie e veleni (con Sacred Body anche critico-fallimento -> fallimento)
    const divineHealth = cls === 'champion' ? getDivineHealthSaveUpgrade(character) : null;
    if (divineHealth) {
        for (const save of SAVES) result[save].conditional.push({ condition: 'disease-poison', source: 'Divine Health', ...(divineHealth.critFailToFail ? { criticalFailureToFailure: true } : {}) });
    }
    return result;
}

/** Apply the adjustments to a rolled degree of success (0 crit failure .. 3 crit success). */
export function adjustSaveDegree(
    adj: SaveDegreeAdjustment,
    degree: 0 | 1 | 2 | 3,
    activeConditions: ConditionalUpgrade['condition'][] = []
): 0 | 1 | 2 | 3 {
    if (degree === 2) {
        const conditional = adj.conditional.some(c => activeConditions.includes(c.condition));
        return adj.successToCriticalSuccess || conditional ? 3 : 2;
    }
    if (degree === 0 && (adj.criticalFailureToFailure || adj.conditional.some(c => c.criticalFailureToFailure && activeConditions.includes(c.condition)))) return 1;
    return degree;
}

/**
 * The unconditional upgrades of a save as degree rules (degreeOfSuccess.ts): applied by the save roll's outcome on their own.
 * The conditional ones (Bravery vs fear, Mental Wards, Divine Health...) are ticks of the situational panel (their Foundry rule), not here.
 */
export function staticSaveDegreeRules(adj: SaveDegreeAdjustment): DegreeAdjustmentRule[] {
    const label = adj.sources.join(', ') || 'Class feature';
    const rules: DegreeAdjustmentRule[] = [];
    if (adj.successToCriticalSuccess) rules.push({ label, adjustments: { success: 'to-critical-success' } });
    if (adj.criticalFailureToFailure) rules.push({ label, adjustments: { criticalFailure: 'to-failure' } });
    return rules;
}

type Translate = (key: string) => string;

/** Human-readable tooltip lines for a save (empty when it has no adjustment). `sources` stay in English: the names are translated here. */
export function describeSaveAdjustment(adj: SaveDegreeAdjustment, t: Translate, language: string): string[] {
    const lines: string[] = [];
    const src = adj.sources.length ? ` (${adj.sources.map(name => localizeSourceName(name, language)).join(', ')})` : '';
    if (adj.successToCriticalSuccess) lines.push(`${t('saves.successToCrit')}${src}`);
    if (adj.criticalFailureToFailure) lines.push(t('saves.critFailToFail'));
    if (adj.halfDamageOnFailure) lines.push(t('saves.halfDamageOnFail'));
    for (const c of adj.conditional) {
        const key = c.condition === 'fear' ? 'saves.successToCritVsFear' : c.condition === 'disease-poison' ? (c.criticalFailureToFailure ? 'saves.successToCritVsDiseasePoisonSacred' : 'saves.successToCritVsDiseasePoison') : c.condition === 'damaging-armor' ? 'saves.successToCritVsDamagingArmor' : 'saves.successToCritVsUndeadMental';
        lines.push(`${t(key)} (${localizeSourceName(c.source, language)})`);
    }
    return lines;
}

export function hasSaveAdjustment(adj: SaveDegreeAdjustment): boolean {
    return adj.successToCriticalSuccess || adj.criticalFailureToFailure || adj.halfDamageOnFailure || adj.conditional.length > 0;
}
