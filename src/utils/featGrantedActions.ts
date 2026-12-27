/**
 * Actions that a feat or class feature grants through a Foundry `GrantItem` rule pointing at the actions compendium
 * (Palatine Detective Dedication -> Mystic Aegis, Eldritch Archer Dedication -> Eldritch Shot, On the Case -> Clue In and
 * Pursue a Lead...). The feat itself is passive, so the action list cannot find them through the feat's own action cost:
 * this reads the rule. Rules with a predicate are conditional grants and are skipped. Single source for the Actions panel
 * (feats owned at the character level) and for the level plan (read-only rows at the level that grants them).
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById, getActions, getAncestryById, getAncestryFeatures, getBackgrounds, getHeritageById, type LoadedAction } from '../data/pf2e-loader';
import { GUNSLINGER_WAYS, getGunslingerWay, hasAdvancedDeed, hasGreaterDeed } from './gunslingerWay';
import { getChampionReaction } from './championReactionSystem';
import { getPsychicSubconsciousMind } from './characterChoices';
import { getMagusStudyData } from './magusSpellcasting';
import { getIkonById, getIkonsByIds, getUsableIkonIds } from './exemplarIkons';
import { getEidolonType } from './summonerEidolon';
import { getDedicationEidolon, hasInitialEidolonAbility } from './summonerDedication';
import { getEidolonAbilities, getEidolonById } from '../data/pets';
import { hasConstructCompanion } from './inventorConstruct';
import { getFatalMethod } from './necromancerThralls';
import { hasImplement, THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';
import { activeSecondClassView, classViewOf } from './classFeatureOf';
import { getClassFeatureByName } from '../data/classFeatures';
import { buildSheetFacts, evaluateSheetPredicate, getReachedClassFeatures } from './activeRules';

/** The packs an action can be granted from: the actions compendium and the adventure one (Iron Lung → Exhale Poison; the generator bundles only the ones feats grant) */
const ACTION_UUID_MARKERS = ['.actionspf2e.Item.', '.adventure-specific-actions.Item.'];

/** The grant waits only for feats the character has (`feat:ostilli-host-dedication` on the actions of that dedication and of its feats) */
function asksOnlyForOwnedFeats(predicate: unknown[], ownedFeats: ReadonlySet<string>): boolean {
    return predicate.every(atom => typeof atom === 'string' && atom.startsWith('feat:') && ownedFeats.has(atom.slice('feat:'.length)));
}

/** Names (original case) of the actions granted without condition by a list of Foundry rules (a condition that only names `ownedFeats` is met). */
export function getActionNamesGrantedByRules(rules: unknown, ownedFeats: ReadonlySet<string> = new Set()): string[] {
    if (!Array.isArray(rules)) return [];
    const names: string[] = [];
    for (const rule of rules as Array<Record<string, unknown>>) {
        if (rule?.key !== 'GrantItem' || (Array.isArray(rule.predicate) && rule.predicate.length > 0 && !asksOnlyForOwnedFeats(rule.predicate, ownedFeats))) continue;
        const uuid = String(rule.uuid ?? '');
        for (const marker of ACTION_UUID_MARKERS) {
            const at = uuid.indexOf(marker);
            if (at >= 0) { names.push(uuid.slice(at + marker.length)); break; }
        }
    }
    return names;
}

// Grants stated in the description only (no GrantItem).
const TEXT_ACTIONS = new Map<string, string[]>([
    ['Demolition Charge', ['Fire in the Hole']], ['Primal Howl', ['Primal Howl']],
    ["Patron's Claim", ["Patron's Claim"]], ["Patron's Presence", ["Patron's Presence"]],
    ['Stitched Familiar', ['Stitching Strike']], ['Spirit Familiar (Witch)', ['Shed Spirit']],
    ['Mated Birds in Paired Flight', ['Rejoin in Flight']],
    ['Necromancer Dedication', ['Command a Thrall']],
    ['Kineticist Dedication', ['Elemental Blast']],
    ['Scrounger Dedication', ['Cobble Together']],
    ['Venture-Gossip Dedication', ['Tell Me More']],
    ['Curse Maelstrom Dedication', ['Expel Maelstrom']],
    ['Mammoth Lord Dedication', ['Call Companion']],
    ['Soulforger Dedication', ['Manifest Soulforged Armament', 'Cleanse Soul Path']],
    ['Captain Dedication', ['Direct Follower']],
    ['Additional Follower', ['Call Follower']],
    ['Infernal Magic', ['Invoke Infernal Potency']],
    ['Crescent Cross Training', ['Crescent Spray']],
    ['Winged Leap', ['Winged Leap']],
    ["Phoenix's Flight", ['Blazing Conflagration']],
    ['Defy Hell', ['Hellbreaker Strike']],
    ['Cruel Piercing', ['Puncture Flesh']],
    ["Talon's Mark", ['Twist Design', 'Adopt Persona']],
    ['Pack of the Beast Lord', ['Amassed Assault']],
    ['Crimson Shroud', ['Swirl Crimson Shroud']],
    ['Sink and Swim', ['Water Transfer']],
    ['Glass Skin', ['Shatter Glass']],
    ['Avenger of Wrath', ['Reactive Strike']],
]);

// Only these nested features grant their actions unchanged. E.g. Kineticist
// Dedication grants Elemental Blast but not the full set of Impulses.
const NESTED_ACTIONS = new Map([
    ['Barbarian Dedication', 'Rage'], ['Investigator Dedication', 'On the Case'],
    ['Exemplar Dedication', 'Divine Spark and Ikons'], ['Spellshield', 'Arcane Bond'],
]);

function actionsOfFeat(entry: CharacterFeat, slugs: ReadonlySet<string>, entries: readonly CharacterFeat[]) {
    const feat = getFeatById(entry.featId);
    if (!feat) return [];
    const actions = getActionNamesGrantedByRules(feat.rules, slugs);
    if (feat.id.startsWith('custom:')) return actions;
    actions.push(...(TEXT_ACTIONS.get(feat.name) ?? []));
    if (feat.id === 'additional-companion' && slugs.has('undead-master-dedication')) actions.push('Call Companion');
    const nested = NESTED_ACTIONS.get(feat.name);
    if (nested) actions.push(...getActionNamesGrantedByRules(getClassFeatureByName(nested)?.rules));
    if (feat.id === 'exemplar-dedication' || feat.id === 'second-ikon') {
        const dedication = feat.id === 'exemplar-dedication' ? entry
            : entries.find(f => getFeatById(f.featId)?.id === 'exemplar-dedication');
        if (dedication) {
            const first = getFeatChoiceValue(dedication, getFeatById(dedication.featId)!, 'firstIkon');
            const id = dedication === entry ? first : getFeatChoiceValue(entry, feat, 'ikon');
            const ikon = id && (dedication === entry || id !== first) ? getIkonById(id) : undefined;
            if (ikon) actions.push(...getActionNamesGrantedByRules(getClassFeatureByName(ikon.name)?.rules));
        }
    }
    return actions;
}

/** Lowercase names of the actions granted by the feats the character owns at its level. */
export function getFeatGrantedActions(character: Pick<Character, 'feats' | 'level' | 'variantRules'>) {
    const names = new Set<string>();
    const classNames = new Set<string>();
    const reached = getEffectiveFeats(character);
    const slugs = new Set(reached.map(entry => getFeatById(entry.featId)?.id ?? entry.featId));
    for (const entry of reached) {
        for (const name of actionsOfFeat(entry, slugs, reached)) {
            const key = name.toLowerCase();
            names.add(key);
            const feat = getFeatById(entry.featId);
            if (feat?.category === 'class' || feat?.category === 'archetype' || feat?.traits.includes('dedication')) classNames.add(key);
        }
    }
    return { names, classNames };
}

export function getFeatGrantedActionNames(character: Pick<Character, 'feats' | 'level' | 'variantRules'>): Set<string> {
    return getFeatGrantedActions(character).names;
}

/**
 * Lowercase names of the actions granted without condition by the ancestry features of the character's own ancestry
 * (Vishkanya Innate Venom -> Envenom). An ancestry feature is not a feat of the character, so the feat reader above never sees it.
 */
export function getAncestryGrantedActionNames(character: Pick<Character, 'ancestryId' | 'level'>): Set<string> {
    const names = new Set<string>();
    const ancestry = character.ancestryId ? getAncestryById(character.ancestryId) : undefined;
    if (!ancestry) return names;
    const slug = ancestry.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    for (const feature of getAncestryFeatures()) {
        if (feature.ancestrySlug !== slug || feature.level > (character.level || 1)) continue;
        for (const name of getActionNamesGrantedByRules(feature.rules)) names.add(name.toLowerCase());
    }
    return names;
}

/** Lowercase names of the actions the character's background grants without condition (Favored -> Name Drop, the Season of Ghosts boons): lot 1K, BE-15. */
export function getBackgroundGrantedActionNames(character: Pick<Character, 'backgroundId'>): Set<string> {
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    return new Set(getActionNamesGrantedByRules(background?.rules).map(n => n.toLowerCase()));
}

/** Surki evolutions whose heritage grants an action (Grand Metamorphosis picks the evolution). */
const EVOLUTION_ACTIONS_READ: ReadonlySet<string> = new Set([
    'evolution:dampening-field', 'evolution:claw-spikes', 'evolution:resonating-membranes', 'evolution:lantern-beam', 'evolution:lantern-strobe',
]);

/**
 * Lowercase names of the actions the character's HERITAGE grants without condition (Elemental Heart Dwarf -> Energy Emanation) or for an evolution it
 * has (Hardshell Surki, Dampening Harmonics): the heritage is not a feat and not an ancestry feature, so the readers above never see its `GrantItem` (lotto R3b).
 */
export function getHeritageGrantedActionNames(character: Character): Set<string> {
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const rules = (heritage?.rules ?? []) as Array<Record<string, unknown>>;
    if (heritage?.name === 'Palace Echoes Kitsune') return new Set(['nudging whisper']);
    const evolved = rules.filter(r => Array.isArray(r.predicate) && r.predicate.length === 1 && EVOLUTION_ACTIONS_READ.has(String(r.predicate[0])));
    const facts = evolved.length > 0 ? buildSheetFacts(character) : undefined;
    const granted = facts ? evolved.filter(r => evaluateSheetPredicate(r.predicate as never, facts) === 'pass').map(r => ({ ...r, predicate: undefined })) : [];
    return new Set(getActionNamesGrantedByRules([...rules, ...granted]).map(n => n.toLowerCase()));
}

/** GrantItem on reached features, including actions filed under a different class. */
const LISTED_CLASS_FEATURE_ACTIONS: ReadonlySet<string> = new Set([
    'reactive-strike', 'avenger', 'divine-spark-and-ikons', 'debilitating-strike', 'master-strike',
    'opportune-riposte', 'intensify-vulnerability', 'inevitable-return', 'extract-element', 'double-spellstrike',
]);

/** Lowercase names of actions granted by reached features and class choices. */
export function getClassFeatureGrantedActionNames(character: Character): Set<string> {
    const features = getReachedClassFeatures(character).filter(source => LISTED_CLASS_FEATURE_ACTIONS.has(source.slug)).map(source => source.name);
    const entries = new Map(getEffectiveFeats(character).map(entry => [getFeatById(entry.featId)?.id, entry]));
    const pick = (dedication: string, flag: string) => {
        const entry = entries.get(dedication);
        return entry && getFeatChoiceValue(entry, getFeatById(entry.featId)!, flag);
    };
    const necromancer = classViewOf(character, 'Necromancer');
    if (necromancer && getFatalMethod(necromancer) === 'puppeteer') features.push('Puppeteer');
    const thaumaturge = classViewOf(character, 'Thaumaturge');
    const chosenImplement = entries.has('thaumaturge-dedication') && entries.has('implement-initiate')
        && (pick('thaumaturge-dedication', 'implement') ?? character.thaumaturgeArchetype?.selectedImplement);
    if (thaumaturge || chosenImplement) {
        for (const implement of THAUMATURGE_IMPLEMENTS) {
            if ((thaumaturge && hasImplement(thaumaturge, implement.id)) || chosenImplement === implement.id) {
                features.push(`Initiate Benefit (${implement.name})`);
            }
        }
    }
    const names = new Set<string>();
    const way = classViewOf(character, 'Gunslinger') && getGunslingerWay(character);
    if (way) {
        names.add(way.slingersReload.toLowerCase());
        names.add(way.initialDeed.toLowerCase());
        if (hasAdvancedDeed(character)) names.add(way.advancedDeed.toLowerCase());
        if (hasGreaterDeed(character)) names.add(way.greaterDeed.toLowerCase());
    }
    if (entries.has('gunslinger-dedication')) {
        const id = pick('gunslinger-dedication', 'way') ?? character.gunslingerArchetype?.selectedWay;
        const selected = Object.values(GUNSLINGER_WAYS).find(w => w.id === id);
        if (selected && entries.has('practiced-reloads')) names.add(selected.slingersReload.toLowerCase());
        if (selected && entries.has("slinger's-readiness")) names.add(selected.initialDeed.toLowerCase());
    }
    const champion = classViewOf(character, 'Champion');
    const cause = entries.has("champion's-reaction") && pick('champion-dedication', 'cause');
    const reaction = champion ? getChampionReaction(champion) : cause && getChampionReaction({
        ...character, classId: getClassIdByName('Champion')!, classSpecializationId: cause,
    });
    if (reaction) names.add(reaction.name.toLowerCase());
    const mind = classViewOf(character, 'Psychic') && getPsychicSubconsciousMind(character);
    if (mind) features.push(mind.name);
    const magus = classViewOf(character, 'Magus');
    if (magus && getMagusStudyData(magus)?.slug === 'volatile-spark') names.add('reloading cascade');
    if (classViewOf(character, 'Inventor') && hasConstructCompanion(character)) names.add('command a construct');
    if (classViewOf(character, 'Exemplar')) {
        for (const ikon of getIkonsByIds(getUsableIkonIds(character))) features.push(ikon.name);
    }
    const summoner = classViewOf(character, 'Summoner');
    const eidolon = summoner && getEidolonType(character);
    const template = eidolon ? getEidolonById(eidolon.id)
        : hasInitialEidolonAbility(character) ? getDedicationEidolon(character)?.template : undefined;
    if (template) for (const ability of getEidolonAbilities(template, character.level)) {
        if (!summoner && ability.kind !== 'initial') continue;
        if (ability.type !== 'passive') names.add(ability.name.toLowerCase());
        // The swarm's forms grant distinct actions described inside each ability.
        if (template.id !== 'swarm') continue;
        if (ability.kind === 'initial') {
            names.add('haunting visage');
            names.add('swarming assault');
        }
        if (ability.kind === 'symbiosis') names.add('redistribute');
        if (ability.kind === 'transcendence') names.add('sickening assault');
    }
    for (const feature of features) {
        for (const name of getActionNamesGrantedByRules(getClassFeatureByName(feature)?.rules)) names.add(name.toLowerCase());
    }
    return names;
}

/** Same free action and frequency, but Improved Familiar Attunement replaces the bonded item everywhere. */
export function withArcaneThesis(character: Partial<Character>, action: LoadedAction): LoadedAction {
    if (action.name !== 'Drain Bonded Item' || character.wizardArcaneThesis !== 'improved-familiar-attunement') return action;
    const wizard = getClassIdByName('Wizard');
    if (!wizard || (character.classId !== wizard && activeSecondClassView(character)?.classId !== wizard)) return action;
    const description = 'Once per day, draw on the magic of your familiar. This turn you can cast a spell you prepared today and already cast without spending a spell slot. You must still Cast a Spell and meet its other requirements.';
    const descriptionIt = 'Una volta al giorno, attingi al potere del tuo famiglio. In questo turno puoi lanciare di nuovo un incantesimo che hai preparato oggi e già lanciato, senza spendere uno slot. Devi comunque Lanciare un Incantesimo e soddisfarne gli altri requisiti.';
    return { ...action, name: 'Drain Familiar', nameIt: 'Scaricare Famiglio', description, descriptionIt,
        rawDescription: description, rawDescriptionIt: descriptionIt };
}

export interface GrantedActionRow {
    /** Level of the feat / class feature that grants the action */
    level: number;
    action: LoadedAction;
}

let actionsByName: Map<string, LoadedAction> | undefined;
export const findGrantedAction = (name: string): LoadedAction | undefined => {
    if (!actionsByName) {
        actionsByName = new Map();
        for (const a of getActions()) if (!actionsByName.has(a.name.toLowerCase())) actionsByName.set(a.name.toLowerCase(), a);
    }
    return actionsByName.get(name.toLowerCase());
};

/** Plan symbol of an action (same shape as the feat/class-feature action icons). */
export function grantedActionSymbol(action: Pick<LoadedAction, 'cost'>): { actionType: 'action' | 'reaction' | 'free'; actionCost: number | null } {
    if (action.cost === 'reaction') return { actionType: 'reaction', actionCost: null };
    if (action.cost === 'free') return { actionType: 'free', actionCost: null };
    return { actionType: 'action', actionCost: Number(action.cost) };
}

/**
 * Every action granted by the character's feats (at the feat's own level, builder mode keeps feats above the character
 * level) and by the given class features (name + level), once per action and level. Order: feats first, then features.
 */
export function getGrantedActionRows(
    character: Pick<Character, 'feats' | 'variantRules'> & Partial<Pick<Character, 'level'>>,
    classFeatures: ReadonlyArray<{ name: string; level: number }> = [],
): GrantedActionRow[] {
    const rows: GrantedActionRow[] = [];
    const seen = new Set<string>();
    const add = (names: string[], level: number) => {
        for (const name of names) {
            const action = findGrantedAction(name);
            const key = `${level}:${name.toLowerCase()}`;
            if (!action || seen.has(key)) continue;
            seen.add(key);
            rows.push({ level, action: withArcaneThesis(character, action) });
        }
    };
    // Future rows follow the full plan. A future Dedication cannot enable a warning row today.
    const level = character.level ?? Infinity;
    const addFeats = (at: number, future: boolean) => {
        const entries = getEffectiveFeats({ ...character, level: at });
        const slugs = new Set(entries.map(f => getFeatById(f.featId)?.id ?? f.featId));
        for (const owned of entries) {
            if ((owned.level > level) === future) add(actionsOfFeat(owned, slugs, entries), owned.level);
        }
    };
    addFeats(level, false);
    if (level < 20) addFeats(20, true);
    for (const feature of classFeatures) add(getActionNamesGrantedByRules(getClassFeatureByName(feature.name)?.rules), feature.level);
    return rows;
}
