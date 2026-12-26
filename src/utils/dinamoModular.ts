/**
 * Modular Dynamo (Sterling Dynamo archetype, 4th level; Guns & Gears): "Your dynamo attack gains the modular trait, as well as one of the following
 * configurations of your choice: power driver (1d6 bludgeoning damage; shove), percussive striker (1d4 bludgeoning damage; agile, finesse), rotating sickle
 * (1d6 slashing damage; trip), or entangling barbs (1d6 piercing damage; grapple). If you have a manually controlled dynamo, these damage dice increase by 1
 * size, as usual, and you can also choose the extendable baton (1d4 bludgeoning damage; finesse, reach), which has the damage increase already factored in.
 * When you use an Interact action to switch configurations using the modular trait, you switch between the initial configuration of dynamo you chose with
 * the Sterling Dynamo Dedication and the new configuration you chose with Modular Dynamo. Special: you can select this feat multiple times. Each time, you
 * choose another configuration and add it to the list of options you can choose when you use an Interact action with the modular trait."
 *
 * Two layers: the configurations the character HAS are one ChoiceSet per copy of the feat (featSupplementRules.ts, flag `modularDynamoConfig`); the one that is
 * ON at the table is sheet state, a toggle `dynamo-config:<id>` in `activeToggles` (none = the initial configuration). The Strike the Dedication gives keeps
 * its id, name and slug (silver, magical, Stasian Smash read them): only its dice, damage type and traits change (`applyDynamoModular`, called by
 * getRuleGrantedStrikes before the alterations). The state is ignored when it is no longer valid (feat above the level, archetype off, configuration not
 * chosen, baton with an automatic dynamo): the Strike falls back to the initial configuration and the toggle is kept, so it works again when it holds.
 */
import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatChoiceValue } from './featChoiceParsing';

/** Id of the Strike the Sterling Dynamo Dedication gives (`granted-<source slug>-<Strike key>`: grantedStrikeId in grantedUnarmedStrikes.ts, which this module cannot import) */
export const STERLING_DYNAMO_STRIKE_ID = 'granted-sterling-dynamo-dedication-sterling-dynamo';
export const DYNAMO_CONFIG_TOGGLE_PREFIX = 'dynamo-config:';
const MODULAR_DYNAMO_SLUG = 'modular-dynamo';
const DEDICATION_SLUG = 'sterling-dynamo-dedication';
const CONFIG_FLAG = 'modularDynamoConfig';

export interface DynamoConfig {
    id: string;
    nameEn: string;
    nameIt: string;
    /** Damage with an automatic dynamo */
    damage: string;
    /** Damage with a manually controlled dynamo (one die size up; the baton has it factored in) */
    manualDamage: string;
    damageType: string;
    traits: string[];
    /** Only with a manually controlled dynamo (extendable baton) */
    manualOnly?: boolean;
}

export const DYNAMO_CONFIGS: DynamoConfig[] = [
    { id: 'power-driver', nameEn: 'Power driver', nameIt: 'Dinamo a leva di potenza', damage: '1d6', manualDamage: '1d8', damageType: 'bludgeoning', traits: ['shove'] },
    { id: 'percussive-striker', nameEn: 'Percussive striker', nameIt: 'Dinamo a percussione', damage: '1d4', manualDamage: '1d6', damageType: 'bludgeoning', traits: ['agile', 'finesse'] },
    { id: 'rotating-sickle', nameEn: 'Rotating sickle', nameIt: 'Falce rotante', damage: '1d6', manualDamage: '1d8', damageType: 'slashing', traits: ['trip'] },
    { id: 'entangling-barbs', nameEn: 'Entangling barbs', nameIt: 'Rampini avvolgenti', damage: '1d6', manualDamage: '1d8', damageType: 'piercing', traits: ['grapple'] },
    { id: 'extendable-baton', nameEn: 'Extendable baton', nameIt: 'Sfollagente estensibile', damage: '1d4', manualDamage: '1d4', damageType: 'bludgeoning', traits: ['finesse', 'reach'], manualOnly: true },
];

/** The active entries of a feat (by slug): effective on the sheet = active (archetype on) and taken at a level up to the character's */
function activeEntries(character: Character, slug: string) {
    const out: Array<{ owned: Character['feats'][number]; loaded: NonNullable<ReturnType<typeof getFeatById>> }> = [];
    for (const owned of getEffectiveFeats(character)) {
        if (owned.level > character.level) continue;
        const loaded = getFeatById(owned.featId);
        if (loaded && loaded.id === slug) out.push({ owned, loaded });
    }
    return out;
}

/** Does the character have the Modular Dynamo feat in effect (the dynamo Strike gains the modular trait)? */
export function hasModularDynamo(character: Character): boolean {
    return activeEntries(character, MODULAR_DYNAMO_SLUG).length > 0 && activeEntries(character, DEDICATION_SLUG).length > 0;
}

/** Is the dynamo manually controlled (the Dedication's pick: `feature:dynamo:manual-*`)? */
export function isManualDynamo(character: Character): boolean {
    const dedication = activeEntries(character, DEDICATION_SLUG)[0];
    return !!dedication && (getFeatChoiceValue(dedication.owned, dedication.loaded, 'dynamo') ?? '').includes('manual');
}

/** The configuration the Dedication's own pick is (`feature:dynamo:manual-power` / `automatic-power` = power driver, `…-percussive` = percussive striker) */
function initialConfigId(character: Character): string | undefined {
    const dedication = activeEntries(character, DEDICATION_SLUG)[0];
    const picked = dedication ? getFeatChoiceValue(dedication.owned, dedication.loaded, 'dynamo') ?? '' : '';
    return picked.endsWith('-power') ? 'power-driver' : picked.endsWith('-percussive') ? 'percussive-striker' : undefined;
}

/**
 * The configurations the character can switch to (one per copy of Modular Dynamo, no repeats, in the order picked); the initial one is not listed: the feat
 * says "choose another configuration", so a copy that picks the same as the Dedication's own gives nothing to switch to.
 */
export function getAvailableDynamoConfigs(character: Character): DynamoConfig[] {
    if (!hasModularDynamo(character)) return [];
    const manual = isManualDynamo(character);
    const initial = initialConfigId(character);
    const out: DynamoConfig[] = [];
    for (const { owned, loaded } of activeEntries(character, MODULAR_DYNAMO_SLUG)) {
        const picked = getFeatChoiceValue(owned, loaded, CONFIG_FLAG) ?? owned.choices?.[0];
        const config = DYNAMO_CONFIGS.find(c => c.id === picked);
        if (!config || (config.manualOnly && !manual) || config.id === initial || out.some(c => c.id === config.id)) continue;
        out.push(config);
    }
    return out;
}

/** The configuration that is on: the toggle, if it names one the character can switch to (otherwise the initial configuration: undefined) */
export function getActiveDynamoConfig(character: Character): DynamoConfig | undefined {
    const on = (character.activeToggles ?? []).filter(t => t.startsWith(DYNAMO_CONFIG_TOGGLE_PREFIX)).map(t => t.slice(DYNAMO_CONFIG_TOGGLE_PREFIX.length));
    if (on.length === 0) return undefined;
    const available = getAvailableDynamoConfigs(character);
    return available.find(c => on.includes(c.id));
}

/** Switch the configuration on (the others go off: one at a time) or back to the initial one (`null`). Other toggles stay. */
export function setDynamoConfig(character: Character, id: string | null): Character {
    const rest = (character.activeToggles ?? []).filter(t => !t.startsWith(DYNAMO_CONFIG_TOGGLE_PREFIX));
    return { ...character, activeToggles: id ? [...rest, `${DYNAMO_CONFIG_TOGGLE_PREFIX}${id}`] : rest };
}

/** The dynamo Strike with the modular trait and the configuration that is on; any other Strike (or a sheet without Modular Dynamo) comes back as it was. */
export function applyDynamoModular(character: Character, strike: LoadedWeapon): LoadedWeapon {
    if (strike.id !== STERLING_DYNAMO_STRIKE_ID || !hasModularDynamo(character)) return strike;
    const config = getActiveDynamoConfig(character);
    const traits = config ? ['unarmed', ...config.traits] : [...strike.traits];
    if (!traits.includes('modular')) traits.push('modular');
    if (!config) return { ...strike, traits };
    return { ...strike, damage: isManualDynamo(character) ? config.manualDamage : config.damage, damageType: config.damageType, traits };
}
