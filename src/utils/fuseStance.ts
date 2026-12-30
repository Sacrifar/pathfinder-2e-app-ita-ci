import type { Character, CharacterFeat } from '../types';
import { getActions, getFeatById, getSpellById, getWeapons, type LoadedAction, type LoadedFeat, type LoadedSpell, type LoadedWeapon } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { effectChoiceOptions, effectChoiceTitle } from './effectChoiceLabels';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { getArchetypeFeatFocusSpellIds } from './archetypeSpellFeats';
import { canEnterLibraryStance } from './stanceRequirements';
import { getEffectiveFeats } from './featSlotUsage';
import { hasFuseStance } from './monkSimpleFeats';
import { getActionNamesGrantedByRules } from './actionGrantRules';
import { getAlteredWornArmor } from './armorAlterations';
import { STANCE_STRIKES } from './stanceStrikeData';
import { wieldedWeapons } from './wieldedWeapons';

export const FUSE_ID = 'fuse-stance';
export const FUSE_TOGGLE = 'stance:fuse-stance';
export const STANCE_FLAGS = ['stance1', 'stance2'] as const;

const slug = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, '-');
export function stancePick(value: unknown): string {
    return typeof value === 'string' ? slug(getFeatById(value)?.name ?? getSpellById(value)?.name ?? value) : '';
}

const needsUnarmored = (description: string) => /requirements?\s+you(?: are|['’]re) unarmored/i.test(description);

function stanceOf(source: LoadedFeat | LoadedAction | LoadedSpell) {
    const id = slug(source.name);
    const def = STANCE_STRIKES.find(s => s.toggle === `stance:${id}`);
    const cost = 'cost' in source ? source.cost : 'castTime' in source ? source.castTime : source.actionType === 'free' ? 'free'
        : source.actionCost === 3 ? '3' : source.actionCost === 2 ? '2' : '1';
    // Some auras only put the propagated Effect in the library. Prefer the actual stance when both exist.
    const library = getEffectLibrary();
    const card = library.find(e => e.stanceSlug === id)
        ?? library.find(e => e.category === 'feat' && !e.stanceSlug && e.name === source.name);
    return {
        id, card, name: source.name, nameIt: source.nameIt || def?.nameIt || source.name,
        unarmored: needsUnarmored(source.description),
        armored: /requirements?\s+you are wearing armor/i.test(source.description),
        description: source.description, descriptionIt: source.descriptionIt || source.description,
        traits: source.traits, cost: cost as LoadedAction['cost'], def,
        // The legacy single-stance UI replaces all attacks even for "can make" stances.
        // Restrict Strikes, not an extra reaction that "can only be used to make Reactive Strikes" (Spear of Doom).
        limited: /only strikes? you can make|you can (?:make only|only make) [^.]*strikes?/i.test(source.description),
    };
}
type Part = ReturnType<typeof stanceOf>;

/** The feat's slot limits even actions learned through a dedication, including grants without a feat entry. */
export function knownStances(character: Character, level: number): Part[] {
    const atSlot = { ...character, level };
    const feats = getEffectiveFeats(atSlot).flatMap(entry => getFeatById(entry.featId) ?? []);
    const spells = getArchetypeFeatFocusSpellIds(atSlot).flatMap(id => getSpellById(id) ?? []);
    const owned = new Set(feats.map(f => f.id));
    const actions = new Set(feats.flatMap(f => getActionNamesGrantedByRules(f.rules, owned)));
    const sources = new Set(feats.map(f => f.name));
    for (const def of STANCE_STRIKES) if (sources.has(def.grantedBy)) actions.add(def.name);
    const known = new Map<string, Part>();
    for (const source of [...feats, ...spells, ...getActions().filter(a => actions.has(a.name) || actions.has(a.id))]) {
        if (!source.traits.includes('stance')) continue;
        const part = stanceOf(source);
        known.set(part.id, part);
    }
    return [...known.values()];
}

export function stancePair(known: Part[], entry: Pick<CharacterFeat, 'choiceMap'>) {
    const [a, b] = STANCE_FLAGS.map(flag => known.find(s => s.id === stancePick(entry.choiceMap?.[flag])));
    return a && b && a !== b ? [a, b] : undefined;
}

export function fusionWarning(parts: Part[] | undefined, t: (key: string) => string, getName: (part: Part) => string) {
    if (!parts) return '';
    const limits = parts.filter(s => s.limited);
    if (limits.length > 1 || (parts.some(s => s.armored) && parts.some(s => s.unarmored))) return t('featChoice.fuseConflict');
    return limits.length ? t('featChoice.fuseLimit').replace('{name}', getName(limits[0])) : '';
}

export function fusionChoices(parts: Part[] | undefined) {
    return parts?.flatMap(part => part.card?.choices.map(choice => ({ part, choice })) ?? []) ?? [];
}

export function fusionFields(parts: Part[] | undefined, { t, getName, language }: PlanChoiceLabels) {
    return fusionChoices(parts).map(({ part, choice }) => ({
        flag: choice.flag,
        prompt: getName(part) + ' — ' + (choice.flag === 'masqueradeOfSeasons' ? t('featChoice.fuseTrait') : effectChoiceTitle(choice, t)),
        options: effectChoiceOptions(choice, t, language),
    }));
}

export function fusedStance(character: Character) {
    if (!hasFuseStance(character)) return;
    const entry = getEffectiveFeats(character).find(e => getFeatById(e.featId)?.id === FUSE_ID);
    if (!entry || entry.level < (getFeatById(FUSE_ID)?.level ?? 0)) return;
    const parts = stancePair(knownStances(character, entry.level), entry);
    if (!parts) return;
    const choices: Record<string, string> = {};
    for (const { choice } of fusionChoices(parts)) {
        const value = entry.choiceMap?.[choice.flag];
        if (!value || !choice.options.some(o => o.value === value)) return;
        choices[choice.flag] = value;
    }
    const saved = entry.choiceMap?.fusedName;
    const custom = typeof saved === 'string' ? saved.trim() : '';
    const costs: LoadedAction['cost'][] = ['free', '1', '2', '3', 'reaction'];
    return {
        id: FUSE_ID, toggle: FUSE_TOGGLE, parts, choices, level: entry.level,
        name: custom || parts.map(s => s.name).join(' + '),
        nameIt: custom || parts.map(s => s.nameIt).join(' + '),
        description: parts.map(s => s.name + ' — ' + s.description).join('\n'),
        descriptionIt: parts.map(s => s.nameIt + ' — ' + s.descriptionIt).join('\n'),
        traits: [...new Set(parts.flatMap(s => s.traits))],
        cost: costs[Math.max(...parts.map(s => costs.indexOf(s.cost)))],
        // A weapon restriction uses the weapon filter, also when the GM must decide between it and a stance Strike.
        exclusive: !parts.some(s => weaponRequired(s.id)) && parts.some(s => s.limited && (!!s.def || s.id === 'sky-and-heaven-stance')),
    };
}

export type Fusion = NonNullable<ReturnType<typeof fusedStance>>;

function weaponRequired(id: string) {
    return id === 'monastic-archer-stance' || id === 'peafowl-stance' || id === 'bullet-dancer-stance';
}

function matchesWeapon(id: string, def: LoadedWeapon, hands?: number, entering = false) {
    if (id === 'bullet-dancer-stance') {
        // Bullet Dancer Dedication treats martial firearms and combination weapons as simple for this ability.
        if (def.name === 'Bayonet' || def.name === 'Reinforced Stock') return !entering;
        return (def.category === 'simple' || def.category === 'martial')
            && (def.group === 'firearm' || def.traits.includes('combination'));
    }
    return id === 'monastic-archer-stance'
        ? def.group === 'bow' && (/^(?:composite )?(?:long|short)bow$/i.test(def.name) || def.traits.includes('monk'))
        : hands === 1 && def.group === 'sword' && def.traits.includes('monk');
}

/** Unless a fused stance requires a specific weapon, the ordinary list is unchanged. */
export function fusionWeaponFilter(character: Character) {
    const parts = activeFusion(character)?.parts.filter(s => weaponRequired(s.id));
    if (!parts?.length) return;
    return (weapon: LoadedWeapon, hands?: number) => parts.some(s => matchesWeapon(s.id, weapon, hands));
}

function wearingArmor(character: Character) {
    const armor = getAlteredWornArmor(character);
    return !!armor && armor.category !== 'unarmored';
}

// Entry only. Changing equipment after entering a single stance must not clear its toggle.
export function singleStanceBlock(character: Character, id: string) {
    if (needsUnarmored(getFeatById(id)?.description ?? '') && wearingArmor(character)) return 'weapons.stanceUnarmored';
}

export function fusionBlock(character: Character, fusion: Fusion) {
    const armored = wearingArmor(character);
    for (const s of fusion.parts) {
        if (armored && s.unarmored) return 'weapons.stanceUnarmored';
        if (!armored && s.armored) return 'weapons.stanceArmored';
        if (s.id === 'everstand-stance' && !character.equippedShield) return 'weapons.stanceShield';
        if (weaponRequired(s.id) && !wieldedWeapons(character, getWeapons())
            .some(({ def, item }) => !!def && matchesWeapon(s.id, def, item.wielded?.hands, true))) {
            if (s.id === 'bullet-dancer-stance') return 'weapons.stanceFirearm';
            return s.id === 'monastic-archer-stance' ? 'weapons.stanceBow' : 'weapons.stanceSword';
        }
        if (!canEnterLibraryStance(character, s.id)) {
            if (s.id === 'cenotaph-stance' || s.id === 'paragons-guard') return 'weapons.stanceShield';
            if (s.id === 'buckler-dance') return 'weapons.stanceBuckler';
            return s.id === 'whirlwind-stance' ? 'weapons.stanceStaff' : 'weapons.stanceUnarmored';
        }
    }
}

export function canEnterFusion(character: Character, fusion: Fusion): boolean {
    return !fusionBlock(character, fusion);
}

const activeCache = new WeakMap<Character, Fusion | null>();
export function activeFusion(character: Character) {
    if (character.activeMonkStance?.stanceId !== FUSE_ID && !character.activeToggles?.includes(FUSE_TOGGLE)) return;
    // Repeated predicate and Strike readers share the same immutable view of the sheet.
    const cached = activeCache.get(character);
    if (cached !== undefined) return cached ?? undefined;
    const fusion = fusedStance(character);
    const active = fusion && canEnterFusion(character, fusion) ? fusion : null;
    activeCache.set(character, active);
    return active ?? undefined;
}
