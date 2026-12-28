import type { Character, CharacterFeat } from '../types';
import { getActions, getFeatById, getWeapons, type LoadedAction, type LoadedFeat, type LoadedWeapon } from '../data/pf2e-loader';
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
    return typeof value === 'string' ? slug(getFeatById(value)?.name ?? value) : '';
}

function stanceOf(source: LoadedFeat | LoadedAction) {
    const id = slug(source.name);
    const def = STANCE_STRIKES.find(s => s.toggle === `stance:${id}`);
    const cost = 'cost' in source ? source.cost : source.actionType === 'free' ? 'free'
        : source.actionCost === 3 ? '3' : source.actionCost === 2 ? '2' : '1';
    return {
        id, name: source.name, nameIt: source.nameIt || def?.nameIt || source.name,
        description: source.description, descriptionIt: source.descriptionIt || source.description,
        traits: source.traits, cost: cost as LoadedAction['cost'], def,
        // The legacy single-stance UI replaces all attacks even for "can make" stances.
        // Fuse Stance limits them only where the actual text says "only".
        limited: /only strikes? you can make|can (?:make )?only (?:make )?[^.]*strikes?/i.test(source.description),
    };
}
type Part = ReturnType<typeof stanceOf>;

/** The feat's slot limits even actions learned through a dedication, including grants without a feat entry. */
export function knownStances(character: Character, level: number): Part[] {
    const feats = getEffectiveFeats({ ...character, level }).flatMap(entry => getFeatById(entry.featId) ?? []);
    const owned = new Set(feats.map(f => f.id));
    const actions = new Set(feats.flatMap(f => getActionNamesGrantedByRules(f.rules, owned)));
    const sources = new Set(feats.map(f => f.name));
    for (const def of STANCE_STRIKES) if (sources.has(def.grantedBy)) actions.add(def.name);
    const known = new Map<string, Part>();
    for (const source of [...feats, ...getActions().filter(a => actions.has(a.name) || actions.has(a.id))]) {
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

export function fusedStance(character: Character) {
    if (!hasFuseStance(character)) return;
    const entry = getEffectiveFeats(character).find(e => getFeatById(e.featId)?.id === FUSE_ID);
    if (!entry || entry.level < (getFeatById(FUSE_ID)?.level ?? 0)) return;
    const parts = stancePair(knownStances(character, entry.level), entry);
    if (!parts) return;
    const saved = entry.choiceMap?.fusedName;
    const custom = typeof saved === 'string' ? saved.trim() : '';
    const costs: LoadedAction['cost'][] = ['free', '1', '2', '3', 'reaction'];
    return {
        id: FUSE_ID, toggle: FUSE_TOGGLE, parts, level: entry.level,
        name: custom || parts.map(s => s.name).join(' + '),
        nameIt: custom || parts.map(s => s.nameIt).join(' + '),
        description: parts.map(s => s.name + ' — ' + s.description).join('\n'),
        descriptionIt: parts.map(s => s.nameIt + ' — ' + s.descriptionIt).join('\n'),
        traits: [...new Set(parts.flatMap(s => s.traits))],
        cost: costs[Math.max(...parts.map(s => costs.indexOf(s.cost)))],
        exclusive: parts.some(s => s.limited && (!!s.def || s.id === 'sky-and-heaven-stance')),
    };
}

export type Fusion = NonNullable<ReturnType<typeof fusedStance>>;

function weaponRequired(id: string) {
    return id === 'monastic-archer-stance' || id === 'peafowl-stance';
}

function matchesWeapon(id: string, def: LoadedWeapon, hands?: number) {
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

export function canEnterFusion(character: Character, fusion: Fusion): boolean {
    const armor = getAlteredWornArmor(character);
    return fusion.parts.every(s => {
        if (armor && armor.category !== 'unarmored' && /requirements?\s+you(?: are|['’]re) unarmored/i.test(s.description)) return false;
        if (s.id === 'everstand-stance') return !!character.equippedShield;
        if (weaponRequired(s.id)) return wieldedWeapons(character, getWeapons())
            .some(({ def, item }) => !!def && matchesWeapon(s.id, def, item.wielded?.hands));
        return canEnterLibraryStance(character, s.id);
    });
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
