/**
 * Rogue Debilitating Strike (azione di classe, livello 9): debilitazioni disponibili e promemoria sul tiro.
 * Tabella app: nessun bersaglio tracciato; il giocatore sceglie le debilitazioni attive (max 1, 2 da livello 15 con
 * Double Debilitation) e le spunta sull'arma. Solo "precision-damage" aggiunge dadi; le altre sono promemoria a valore zero.
 */

import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import type { OptionalRollModifier } from './situationalEffects';
import { isRogue } from './rogueRacket';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { viewForClass } from './classFeatureOf';

export interface RogueDebilitation {
    id: string;
    en: string;
    it: string;
    /** slug e _id Foundry del talento che la sblocca; assente = sempre disponibile */
    feat?: { slug: string; rawId: string };
    /** un secondo talento che da' la stessa debilitazione */
    orFeat?: { slug: string; rawId: string };
    minLevel?: number;
    /** dadi di precisione/danno aggiunti al tiro (solo se presenti) */
    dice?: string;
    diceType?: 'precision';
    /** danno persistente fisso della debilitazione (Bloody): promemoria con il valore, mai nel tiro del Colpo */
    persistentDice?: string;
    /** solo su colpo critico (Critical Debilitation) */
    onlyCritical?: boolean;
}

export const ROGUE_DEBILITATIONS: RogueDebilitation[] = [
    { id: 'enfeebled', en: 'Enfeebled 1', it: 'Indebolito 1' },
    { id: 'speed-penalty', en: '-10 ft status penalty to Speeds', it: 'Penalità di status di -3 m alle Velocità' },
    { id: 'stupefied', en: 'Stupefied 1', it: 'Sbigottito 1', feat: { slug: 'eldritch-debilitations', rawId: 'kUv9eiP8Zhck70WZ' } },
    { id: 'prevent-step', en: "Can't Step", it: 'Non può fare Passo', feat: { slug: 'eldritch-debilitations', rawId: 'kUv9eiP8Zhck70WZ' } },
    { id: 'frightened', en: 'Frightened 1', it: 'Spaventato 1', feat: { slug: 'heartless-debilitations', rawId: '30iI5riJ2E2UHyhL' } },
    { id: 'weakness-heartless', en: 'Weakness 5 to bleed and poison', it: 'Debolezza 5 a sanguinamento e veleno', feat: { slug: 'heartless-debilitations', rawId: '30iI5riJ2E2UHyhL' } },
    { id: 'prevent-reactions', en: "Can't use reactions", it: 'Non può usare reazioni', feat: { slug: 'tactical-debilitations', rawId: 'Xdmz09kzLjIxWz9C' } },
    { id: 'prevent-flanking', en: "Can't flank or contribute to flanking", it: 'Non può fiancheggiare né contribuire al fiancheggiamento', feat: { slug: 'tactical-debilitations', rawId: 'Xdmz09kzLjIxWz9C' }, orFeat: { slug: 'methodical-debilitations', rawId: 'CkK7WwaWnrLXK9sW' } },
    { id: 'reduce-cover', en: 'No circumstance bonus to AC from Raise a Shield or lesser/standard cover. Only +2 from greater cover or Take Cover', it: 'Niente bonus di circostanza alla CA da Alzare lo Scudo o copertura lieve/standard. Solo +2 da copertura maggiore o Andare in Copertura', feat: { slug: 'methodical-debilitations', rawId: 'CkK7WwaWnrLXK9sW' } },
    { id: 'clumsy', en: 'Clumsy 1', it: 'Maldestro 1', feat: { slug: 'vicious-debilitations', rawId: 'zt5CWn3UrPViwaB3' } },
    { id: 'weakness-vicious', en: 'Weakness 5 to bludgeoning, piercing or slashing (your choice)', it: 'Debolezza 5 a contundente, perforante o tagliente (a scelta)', feat: { slug: 'vicious-debilitations', rawId: 'zt5CWn3UrPViwaB3' } },
    { id: 'off-guard', en: 'Off-guard', it: 'Impreparato', feat: { slug: 'precise-debilitations', rawId: 'wvJBIzgS298ZRp6w' } },
    { id: 'precision-damage', en: '+2d6 precision damage from your subsequent attacks', it: '+2d6 danni di precisione dai tuoi attacchi successivi', feat: { slug: 'precise-debilitations', rawId: 'wvJBIzgS298ZRp6w' }, dice: '2d6', diceType: 'precision' },
    // Player Core: "Debilitation The target takes 3d6 persistent bleed damage" (the Foundry description says plain 3d6 bleed). Separate fixed effect of the
    // Debilitating Strike free action, not part of the Strike's damage: a reminder (`persistentDice`), never dice in the roll.
    { id: 'bloody', en: '3d6 persistent bleed damage', it: '3d6 danni persistenti da sanguinamento', feat: { slug: 'bloody-debilitation', rawId: 'QicYF43HqgpOBLzo' }, minLevel: 12, persistentDice: '3d6' },
    // The «critical hit only» note is not part of the text: `onlyCritical` makes the weapon tick and the Rogue window add the same marker (QA FL-B2)
    { id: 'critical', en: 'Fortitude save vs class DC (incapacitation), best to worst: unaffected / Slowed 1 / Slowed 2 / Paralyzed', it: 'TS su Tempra contro CD di classe (Incapacitazione), dal risultato migliore al peggiore: nessun effetto / Rallentato 1 / Rallentato 2 / Paralizzato', feat:{ slug: 'critical-debilitation', rawId: 'lPTcPIshChHWz4J6' }, minLevel: 12, onlyCritical: true },
];

const hasFeat = (character: Character, f: { slug: string; rawId: string }) =>
    getEffectiveFeats(character).some(x => x.featId === f.slug || x.featId === f.rawId);

export function hasDebilitatingStrike(character: Character): boolean {
    return isRogue(character) && character.level >= 9;
}

/** Numero massimo di debilitazioni attive: 1, 2 da livello 15 (Double Debilitation). */
export function getMaxDebilitations(character: Character): number {
    return character.level >= 15 ? 2 : 1;
}

export function getAvailableDebilitations(character: Character): RogueDebilitation[] {
    if (!hasDebilitatingStrike(character)) return [];
    return ROGUE_DEBILITATIONS.filter(d => (!d.feat || hasFeat(character, d.feat) || (!!d.orFeat && hasFeat(character, d.orFeat)))
        && (d.minLevel ?? 0) <= character.level);
}

/**
 * In `character.rogueDebilitations` l'ordine conta: valgono le prime disponibili fino al massimo del livello, le altre restano salvate. La stringa
 * vuota e' un posto che il giocatore ha liberato: lo tiene occupato, cosi' la scelta salvata per un livello piu' alto non scivola li'.
 */
const EMPTY_PLACE = '';

/** I posti che valgono a questo livello: id disponibili o posti vuoti */
const placesAtLevel = (character: Character, saved: string[]): string[] => {
    const available = getAvailableDebilitations(character);
    return saved.filter(id => id === EMPTY_PLACE || available.some(d => d.id === id)).slice(0, getMaxDebilitations(character));
};

/** Debilitazioni scelte e ancora valide (talento posseduto, limite rispettato). */
export function getActiveDebilitations(character: Character): RogueDebilitation[] {
    const available = getAvailableDebilitations(character);
    return placesAtLevel(character, character.rogueDebilitations ?? [])
        .map(id => available.find(d => d.id === id)).filter((d): d is RogueDebilitation => !!d);
}

/**
 * L'elenco da salvare dopo un clic sulla spunta. Si parte da tutto il salvato e cambia solo la voce cliccata: le scelte che a questo livello non
 * valgono restano (builder: abbassare il livello non cancella niente).
 */
export function toggleDebilitation(character: Character, id: string): string[] {
    const saved = character.rogueDebilitations ?? [];
    let next: string[];
    if (getActiveDebilitations(character).some(d => d.id === id)) {
        next = saved.map(x => (x === id ? EMPTY_PLACE : x));
    } else {
        next = saved.filter(x => x !== id);
        if (placesAtLevel(character, next).includes(EMPTY_PLACE)) next[next.indexOf(EMPTY_PLACE)] = id;
        else next.push(id);
    }
    while (next.length > 0 && next[next.length - 1] === EMPTY_PLACE) next.pop();
    return next;
}

/** CD di classe del Ladro (Des), per il promemoria di Critical Debilitation / Master Strike. */
export function getRogueClassDC(character: Character): number | undefined {
    // con la Classe Doppia la CD del Ladro anche quando e' la seconda classe (classFeatureOf.ts)
    return calculateClassDCWithConditions(viewForClass(character, 'Rogue'), normalizeKeyAbilityOptions(['dex']))?.value;
}

/**
 * Tick opzionali sull'arma: una voce per debilitazione attiva (solo promemoria, tranne i dadi di Precise). Bloody è un promemoria
 * con il valore (`persistentDice`: 3d6 persistenti da sanguinamento, effetto separato dal danno del Colpo), mai dadi nel tiro.
 * Per colpire serve un bersaglio impreparato che subisca danni: il giocatore lo verifica al tavolo.
 */
export function getDebilitatingStrikeModifiers(character: Character): OptionalRollModifier[] {
    return getActiveDebilitations(character).map(d => {
        const dc = d.id === 'critical' ? getRogueClassDC(character) : undefined;
        const suffix = dc !== undefined ? ` (DC ${dc})` : '';
        const suffixIt = dc !== undefined ? ` (CD ${dc})` : '';
        return {
            id: `rogue:debilitating-strike:${d.id}`,
            // The roll and the weapon tick already print the dice. The persistent button also prints its own amount.
            name: d.dice ? 'Debilitating Strike' : `Debilitating Strike: ${d.en}${suffix}`,
            sourceIt: d.persistentDice || d.dice ? 'Colpo Debilitante' : `Colpo Debilitante: ${d.it}${suffixIt}`,
            bonus: 0,
            ...(d.dice ? { dice: d.dice } : {}),
            bonusType: d.diceType === 'precision' ? 'precision' : 'untyped',
            selectors: ['damage'],
            // Off-guard triggers the free action. Later attacks only need the target to still have the debilitation.
            conditions: d.id === 'precision-damage' ? ['target:mark:precise-debilitations'] : ['off-guard'],
            // La spunta mostra `source` in inglese (`sourceIt` in italiano): stesso testo completo, con debilitazione e CD
            source: d.persistentDice || d.dice ? 'Debilitating Strike' : `Debilitating Strike: ${d.en}${suffix}`,
            ...(d.onlyCritical ? { critical: true } : {}),
            ...(d.persistentDice ? {
                degreeNote: `${d.persistentDice} persistent bleed damage from the debilitation, taken at the end of the target's turns (separate effect: not doubled on a critical hit, not part of this roll's total)`,
                degreeNoteIt: `${d.persistentDice} danni persistenti da sanguinamento dalla debilitazione, subiti a fine turno del bersaglio (effetto separato: non raddoppiano con un colpo critico, non fanno parte del totale di questo tiro)`,
                // A fixed effect of its own: never multiplied
                persistentRoll: { base: d.persistentDice, multiplies: false, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
            } : {}),
        } as OptionalRollModifier;
    });
}

/** Master Strike (livello 19): TS su Tempra del bersaglio contro la CD di classe maestra. */
export function getMasterStrikeDC(character: Character): number | undefined {
    if (!isRogue(character) || character.level < 19) return undefined;
    return getRogueClassDC(character);
}
