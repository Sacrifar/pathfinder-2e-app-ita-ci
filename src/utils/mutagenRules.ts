/**
 * I mutageni della libreria degli effetti e le regole del loro svantaggio. Modulo puro (lo legge effectInstances.ts, quindi niente
 * import di activeRules.ts o della durata: quella è in mutagenDuration.ts).
 *
 * «Mutagens always convey one or more beneficial effects (Benefit) and one or more detrimental effects (Drawback)» (Player Core 2,
 * «Mutagens»). Foundry non segna quali regole sono lo svantaggio: sono i modificatori negativi, le debolezze, le condizioni concesse,
 * le regole che peggiorano il grado di successo e la spunta di penalità (Sereno). Il test `mutagens.test.ts` elenca, famiglia per famiglia, le
 * regole tolte e fallisce se la libreria ne aggiunge una non censita.
 */
import type { ActiveEffect, Character } from '../types/character';
import { getEffectById, type EffectDef, type EffectRule } from '../data/effectLibrary';
import { getAlchemistResearchField } from './alchemistResearchField';
import { classViewOf } from './classFeatureOf';
import { hasMutantPhysiqueAvailable, isMutagenPerfect } from './alchemistMutagens';
import { hasBlazingMutagen, hasExtendElixir, hasMutantInnervation } from './alchemistSimpleFeats';
import type { OptionalRollModifier } from './situationalEffects';
import { PHYSICAL_MUTAGEN_TOGGLES, hasMutagenCard, type PhysicalMutagen } from './alchemistPhysicalMutagens';

export const isMutagenEffect = (def: Pick<EffectDef, 'name'>): boolean => /\bMutagen\b/.test(def.name);

function isDrawbackRule(rule: EffectRule): boolean {
    if (rule.key === 'Weakness') return true;
    // A negative formula too (Bendy-Arm: «@weapon.system.damage.dice * -1»)
    if (rule.key === 'FlatModifier') return typeof rule.value === 'number' ? rule.value < 0 : typeof rule.value === 'string' && /^\s*-|\*\s*-\d+\s*$/.test(rule.value);
    // The conditions a mutagen puts on you (Deadweight: Encumbered, Hydra: Clumsy 1, Pallesthetic: Blinded)
    if (rule.key === 'GrantItem') return /\.conditionitems\.Item\./.test(String(rule.uuid));
    if (rule.key === 'AdjustDegreeOfSuccess') return Object.values((rule.adjustment ?? {}) as Record<string, unknown>).includes('one-degree-worse');
    if (rule.key === 'ActiveEffectLike') return rule.mode === 'subtract';
    if (rule.key === 'LoseHitPoints') return true;
    return rule.key === 'RollOption' && String(rule.option).includes('penalty');
}

/**
 * Perfect Mutagen: «When under the effect of a mutagen you crafted, you do not suffer its drawback.» Vale per i mutageni accesi da te;
 * quelli ricevuti da un alleato non sono di tua creazione. La fiala di campo del mutagenista toglie lo svantaggio di un mutageno qualsiasi.
 * Senza la scheda (offerte, anteprime senza personaggio) non cambia nulla.
 */
export function withoutSuppressedDrawbacks(rules: EffectRule[], def: EffectDef, effect: Pick<ActiveEffect, 'id' | 'fromAlly'>, character?: Character): EffectRule[] {
    if (!character || !isMutagenEffect(def)) return rules;
    return suppressesDrawback(character, effect) ? rules.filter(rule => !isDrawbackRule(rule)) : rules;
}

function suppressesDrawback(character: Character, effect: Pick<ActiveEffect, 'id' | 'fromAlly'>): boolean {
    return !!character.mutagenVials?.[effect.id] || (!effect.fromAlly && isMutagenPerfect(character));
}

// Player Core 2, Serene Mutagen. The effect file only carries the Strike half.
export function sereneSpellPenalty(character: Character): boolean {
    return !!character.activeEffects?.some(e => getEffectById(e.effectId)?.name.startsWith('Serene Mutagen (')
        && !suppressesDrawback(character, e));
}

const INNERVATION_SKILLS = ['deception', 'diplomacy', 'intimidation', 'medicine', 'nature', 'performance', 'religion', 'survival'];

/** I mutageni di Innervazione Mutante e la riga della carta col beneficio in più */
const INNERVATION_NOTES: ReadonlyArray<[string, string]> = [
    ['Cognitive Mutagen', 'effects.innervationCognitive'],
    ['Serene Mutagen', 'effects.innervationSerene'],
    ['Silvertongue Mutagen', 'effects.innervationSilvertongue'],
];

/**
 * Mutant Innervation (14°), Cognitive Mutagen: «You also gain the mutagen's item bonus to Deception, Diplomacy, Intimidation, Medicine,
 * Nature, Performance, Religion, and Survival checks.» Il valore è quello del bonus di oggetto del grado bevuto (la regola con Arcano).
 */
export function withMutantInnervation(rules: EffectRule[], def: EffectDef, character?: Character): EffectRule[] {
    if (!character || !def.name.startsWith('Cognitive Mutagen') || !hasMutantInnervation(character)) return rules;
    const bonus = rules.find(r => r.key === 'FlatModifier' && r.type === 'item' && Array.isArray(r.selector) && r.selector.includes('arcana'));
    return bonus ? [...rules, { ...bonus, selector: INNERVATION_SKILLS }] : rules;
}

/** La chiave di un mutageno acceso: l'id della carta, o `physical:<mutageno>` per un interruttore del modale */
export const physicalMutagenKey = (mutagen: PhysicalMutagen): string => `physical:${mutagen}`;

/** Il mutageno di una chiave `physical:…`; `undefined` per l'id di una carta */
export const physicalMutagenOfKey = (key: string): PhysicalMutagen | undefined =>
    key.startsWith('physical:') ? (key.slice('physical:'.length) as PhysicalMutagen) : undefined;

export function isMutagenOn(character: Character, key: string): boolean {
    const physical = physicalMutagenOfKey(key);
    if (physical) return !!character.activeToggles?.includes(PHYSICAL_MUTAGEN_TOGGLES[physical]);
    const effect = character.activeEffects?.find(e => e.id === key);
    const def = effect && getEffectById(effect.effectId);
    return !!def && isMutagenEffect(def);
}

/**
 * Blazing Mutagen (8°): «While under the effects of the mutagen, your melee Strikes deal 1d4 additional persistent fire damage. …
 * If your persistent fire damage ends, you no longer deal persistent fire damage with your Strikes.» Il danno persistente è un tiro a
 * parte del Colpo (PersistentStrikeButtons), mai nel totale; vale finché la spunta del mutageno è messa.
 */
export function getBlazingMutagenModifiers(character: Character, ranged: boolean): OptionalRollModifier[] {
    if (ranged || !hasBlazingMutagen(character) || !(character.mutagenBlazing ?? []).some(key => isMutagenOn(character, key))) return [];
    return [{
        id: 'alchemist:blazing-mutagen', name: 'Blazing Mutagen (1d4 persistent fire)', bonus: 0, bonusType: 'untyped',
        selectors: ['damage'], conditions: [], source: 'Blazing Mutagen', sourceIt: 'Mutageno Ardente',
        persistentRoll: { base: '1d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
    }];
}

/**
 * Advanced Vials del mutagenista (11°): «When you drink one of your field vials, you also gain resistance to physical damage for the
 * same duration. The resistance is equal to half your level.» Vale finché un mutageno soppresso da una fiala è acceso.
 */
export function fieldVialResistance(character: Character): number {
    const drunk = Object.keys(character.mutagenVials ?? {}).some(key => isMutagenOn(character, key));
    return drunk && isMutagenist(character, 11) ? Math.floor(character.level / 2) : 0;
}

/** L'Alchimista mutagenista (anche come seconda classe) dal livello dato */
export function isMutagenist(character: Character, minLevel = 1): boolean {
    const view = classViewOf(character, 'Alchemist');
    return !!view && view.level >= minLevel && getAlchemistResearchField(view) === 'mutagenist';
}

/**
 * Extend Elixir (12°): «When you consume one of your alchemical items that has the elixir and infused traits and a duration of 1 minute
 * or longer, that elixir's duration is doubled.» I mutageni hanno il tratto elisir; vale per quelli accesi da te (la scheda non sa se
 * l'oggetto è infuso, né se è di Alchimia Rapida col suo tetto di 10 minuti).
 */
export function mutagenDurationFactor(character: Character, effect: Pick<ActiveEffect, 'effectId' | 'fromAlly'>): 1 | 2 {
    const def = getEffectById(effect.effectId);
    return !effect.fromAlly && !!def && isMutagenEffect(def) && hasExtendElixir(character) ? 2 : 1;
}

/** La durata dei dati («10 minutes») come vale sulla scheda */
export function mutagenDuration(character: Character, effect: Pick<ActiveEffect, 'effectId' | 'fromAlly'>, duration: string | undefined): string | undefined {
    const factor = mutagenDurationFactor(character, effect);
    return factor === 1 ? duration : duration?.replace(/^(\d+)(?=\s)/, n => String(Number(n) * factor));
}

/** Mutageni accesi: quelli della libreria e quelli fisici del modale dell'Alchimista */
function activeMutagenCount(character: Character): number {
    const fromLibrary = (character.activeEffects ?? []).filter(e => {
        const def = getEffectById(e.effectId);
        return !!def && isMutagenEffect(def);
    }).length;
    const toggles = character.activeToggles ?? [];
    const physical = (Object.keys(PHYSICAL_MUTAGEN_TOGGLES) as PhysicalMutagen[])
        .filter(m => toggles.includes(PHYSICAL_MUTAGEN_TOGGLES[m]) && !hasMutagenCard(character, m));
    return fromLibrary + physical.length;
}

/** Le righe in più sulla carta (e nell'anteprima) di un mutageno: Mutageno Perfetto, e il promemoria quando ne sono accesi troppi */
export function mutagenNoteKeys(character: Character, effect: Pick<ActiveEffect, 'id' | 'effectId' | 'fromAlly'>): string[] {
    const def = getEffectById(effect.effectId);
    if (!def || !isMutagenEffect(def)) return [];
    const keys: string[] = [];
    if (def.name.startsWith('Serene Mutagen (') && !suppressesDrawback(character, effect)) keys.push('effects.sereneSpellPenalty');
    if (!effect.fromAlly && isMutagenPerfect(character)) keys.push('effects.mutagenPerfect');
    if (mutagenDurationFactor(character, effect) === 2) keys.push('effects.mutagenExtended');
    // Mutant Physique + Quicksilver: a Step of 10 feet and squeezing, no number on the sheet (the other two mutagens are applied by their rules and Strikes)
    if (def.name.startsWith('Quicksilver Mutagen') && hasMutantPhysiqueAvailable(character)) keys.push('alchemist.mutantPhysique.quicksilver');
    if (hasMutantInnervation(character)) keys.push(...INNERVATION_NOTES.filter(([name]) => def.name.startsWith(name)).map(([, key]) => key));
    const count = activeMutagenCount(character);
    // Greater Field Discovery del mutagenista (13°): due mutageni insieme, con benefici e svantaggi di entrambi
    if (isMutagenist(character, 13)) {
        if (count > 2) keys.push('effects.mutagenThird');
    } else if (count > 1) keys.push('effects.mutagenTwoNoDiscovery');
    return keys;
}
