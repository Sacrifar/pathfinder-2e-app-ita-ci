/**
 * Warrior of Legend (alternate Fighter class feature): benedizione e maledizione.
 * Stato: `Character.fighterWarriorOfLegend` = tipo di danno fisico della debolezza maledetta (assente = Guerriero normale).
 * Effetti calcolati: debolezza pari a meta' livello (min 1), Acrobazia e Atletica addestrate, niente addestramento
 * nelle armature pesanti (Armor Expertise/Mastery restano su leggere/medie/senza armatura), Diehard come talento
 * bonus, Warrior of Legend Dedication obbligatoria dal 2o livello (concessa da classArchetypeDedication.ts), maestria/leggenda delle armi su
 * lance e armi in asta. Doomed 2 quando subisci danni dalla debolezza: pulsante nel FighterModal (`applyCursedDamageDoomed`).
 */

import type { Character, Weakness } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getConditionSlug } from './conditionModifiers';
import { getEffectiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { viewForClass } from './classFeatureOf';

export const WARRIOR_OF_LEGEND_TYPES = ['bludgeoning', 'piercing', 'slashing'] as const;
export type WarriorOfLegendType = typeof WARRIOR_OF_LEGEND_TYPES[number];

export const WARRIOR_OF_LEGEND_GRANT = 'class-feature:warrior-of-legend:diehard';
export const WARRIOR_OF_LEGEND_DEDICATION_GRANT = 'class-feature:warrior-of-legend:dedication';
export const WARRIOR_OF_LEGEND_WEAKNESS_ID = 'derived:fighter:warrior-of-legend';
/** Gruppi di armi a cui maestria e leggenda si applicano al posto del gruppo scelto. */
export const WARRIOR_OF_LEGEND_WEAPON_GROUPS = ['spear', 'polearm'] as const;

/**
 * Il tipo per il personaggio intero: il Guerriero puo' essere la prima o (Classe Doppia) la seconda classe. Solo per cio' che si
 * applica una volta al personaggio (debolezza, Duro a Morire); quello che appartiene a una classe (armature, Blocco con lo Scudo,
 * armi, abilita') legge `getWarriorOfLegendType` sulla vista di quella classe, o toglierebbe qualcosa anche all'altra.
 */
export function getCharacterWarriorOfLegendType(character: Character): WarriorOfLegendType | undefined {
    return getWarriorOfLegendType(viewForClass(character, 'Fighter'));
}

/** Tipo della debolezza maledetta, se la classe di `character` (il PG o la vista di una sua classe) e' un Guerriero con Warrior of Legend. */
export function getWarriorOfLegendType(character: Pick<Character, 'classId' | 'fighterWarriorOfLegend'>): WarriorOfLegendType | undefined {
    const t = character.fighterWarriorOfLegend;
    if (!t || !(WARRIOR_OF_LEGEND_TYPES as readonly string[]).includes(t)) return undefined;
    if (!character.classId || character.classId !== getClassIdByName('Fighter')) return undefined;
    return t as WarriorOfLegendType;
}

/**
 * I privilegi della classe che il personaggio ha davvero: «You don't gain Shield Block as a class feature.» Lo leggono il piano
 * dei livelli (computer e telefono), la stampa e i prerequisiti.
 */
export function getOwnedClassFeatures<T extends { name: string }>(character: Pick<Character, 'classId' | 'fighterWarriorOfLegend'>, features: T[]): T[] {
    return getWarriorOfLegendType(character) ? features.filter(f => f.name !== 'Shield Block') : features;
}

export function getWarriorOfLegendWeaknessValue(level: number): number {
    return Math.max(1, Math.floor((level || 1) / 2));
}

/** Abilita' addestrate dalla feature (entrambe, invece di una a scelta). */
export function getWarriorOfLegendSkills(character: Character): string[] {
    return getWarriorOfLegendType(character) ? ['Acrobatics', 'Athletics'] : [];
}

/** Diehard (bonus feat) e debolezza maledetta; idempotente. La Dedizione e' concessa dallo step generico dei class archetype. */
export function applyWarriorOfLegend(character: Character): Character {
    const type = getCharacterWarriorOfLegendType(character);
    // feats-grezzo: rigenerazione della voce concessa (Diehard bonus): parte dalla lista completa e la restituisce completa
    let feats = character.feats || [];
    const hasGrant = feats.some(f => f.grantedBy === WARRIOR_OF_LEGEND_GRANT);
    // Le copie ATTIVE di Diehard non concesse da questa feature si ricalcolano a ogni passaggio (come ensureOracleMysteryFeat):
    // se Archetipo Gratuito si riaccende, un Diehard a mano nello slot archetipo torna attivo e la concessione va tolta.
    // Effettive: un Diehard a mano preso a un livello sopra quello del PG non ha ancora effetto (il limite di morte lo ignora), quindi
    // non toglie la concessione; slug e _id Foundry sono la stessa voce (featIdMatches).
    const ownedActive = getEffectiveFeats(character).some(f => featIdMatches(f.featId, 'diehard') && f.grantedBy !== WARRIOR_OF_LEGEND_GRANT);
    const wanted = !!type && !ownedActive;
    if (wanted && !hasGrant) {
        feats = [...feats, { featId: 'diehard', level: 1, source: 'bonus', slotType: 'general', grantedBy: WARRIOR_OF_LEGEND_GRANT }];
    } else if (!wanted && hasGrant) {
        feats = feats.filter(f => f.grantedBy !== WARRIOR_OF_LEGEND_GRANT);
    }
    const base = (character.weaknesses || []).filter(w => w.id !== WARRIOR_OF_LEGEND_WEAKNESS_ID);
    let weaknesses: Weakness[] = base;
    if (type) {
        weaknesses = [...base, {
            id: WARRIOR_OF_LEGEND_WEAKNESS_ID, type, value: getWarriorOfLegendWeaknessValue(character.level || 1),
            origin: 'derived', source: { kind: 'feat', name: 'Warrior of Legend', nameIt: 'Guerriero Leggendario' },
        } as Weakness];
    }
    // feats-grezzo: confronto di identita' con la lista completa di partenza (nessuna lettura di possesso)
    const featsSame = feats === (character.feats || []);
    const weakSame = weaknesses.length === (character.weaknesses || []).length && !type;
    if (featsSame && weakSame) return character;
    return { ...character, feats, weaknesses };
}

/** Took damage of the cursed type: Doomed 2 unless the doomed value is already higher. */
export function applyCursedDamageDoomed(character: Character): Character {
    const conditions = character.conditions || [];
    const idx = conditions.findIndex(c => getConditionSlug(c.id) === 'doomed');
    if (idx < 0) return { ...character, conditions: [...conditions, { id: 'doomed', value: 2 }] };
    if ((conditions[idx].value ?? 1) >= 2) return character;
    return { ...character, conditions: conditions.map((c, i) => i === idx ? { ...c, value: 2 } : c) };
}
