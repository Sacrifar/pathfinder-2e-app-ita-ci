/**
 * L-E5b-2. «Applica effetto…» del GM: ricerca tra gli effetti subiti della libreria (`received`) e scrittura sul bersaglio scelto.
 * Giocatore = un gift con `effect` (id, grado, scelte: mai regole; le regole le legge il ricevente dal proprio catalogo, vedi `sessionGift.ts`).
 * Creatura = una riga in più nel commento (`note`) delle sue statistiche (`appendToNote`, un'operazione `note-append` applicata al valore letto
 * al momento della scrittura): il tracker delle creature non ha effetti attivi, solo condizioni e commento.
 */

import { effectNameIt, getReceivedEffects, type EffectDef } from '../data/effectLibrary';
import { en as enStrings } from '../i18n/en';
import { it as itStrings } from '../i18n/it';
import { createActiveEffect, effectChoicesComplete, normalizeEffectChoices } from './effectInstances';
import type { SessionEffectPayload } from './sessionGift';
import type { ApplyTarget } from './strikeEffectApply';

/** Nomi che il GM vede: italiano se c'e' la traduzione e la lingua e' l'italiano, altrimenti l'inglese */
export function effectDisplayName(def: Pick<EffectDef, 'name' | 'category'>, language: string): string {
    return language === 'it' ? effectNameIt(def) ?? def.name : def.name;
}

const normalize = (text: string): string => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Massimo di voci mostrate nell'elenco: la ricerca restringe, l'elenco intero non serve a colpo d'occhio */
export const EFFECT_APPLY_LIST_LIMIT = 40;

/** Effetti subiti il cui nome (inglese o italiano) contiene il testo, in ordine alfabetico del nome mostrato; testo vuoto = tutti */
export function searchReceivedEffects(query: string, language: string, effects: readonly EffectDef[] = getReceivedEffects()): EffectDef[] {
    const needle = normalize(query.trim());
    return effects
        .filter(def => needle === '' || normalize(`${def.name} ${effectNameIt(def) ?? ''}`).includes(needle))
        .sort((a, b) => effectDisplayName(a, language).localeCompare(effectDisplayName(b, language), language));
}

/**
 * Il contenuto del gift per l'effetto con grado e scelte fatti dal GM: solo id, grado (se la voce lo prevede) e scelte valide.
 * Undefined finche' le scelte visibili non sono tutte fatte (il pulsante resta spento).
 */
export function buildEffectPayload(def: EffectDef, rank: number, choices: Record<string, string>): SessionEffectPayload | undefined {
    if (!effectChoicesComplete(def, choices)) return undefined;
    // Stessa normalizzazione della creazione dell'effetto attivo: grado e scelte validi per la voce
    const active = createActiveEffect(def, 'payload', { rank, choices: normalizeEffectChoices(def, choices) });
    return {
        effectId: def.id,
        ...(active.rank !== undefined ? { rank: active.rank } : {}),
        ...(active.choices && Object.keys(active.choices).length > 0 ? { choices: active.choices } : {}),
    };
}

/** Come l'effetto compare nel commento di una creatura: «Effetto: Maledizione dell'inciampo» */
export function effectNoteLine(prefix: string, name: string): string {
    return `${prefix}: ${name}`;
}

/**
 * La riga di commento di un effetto nella lingua del GM, piu' la stessa riga nelle altre lingue: il confronto con le righe gia' presenti
 * (`appendToNote`) le considera tutte, cosi' lo stesso effetto inviato prima da un GM in inglese e poi da uno in italiano non si somma.
 */
export function effectNoteLines(def: Pick<EffectDef, 'name' | 'category'>, language: string): { line: string; alternatives: string[] } {
    const renders = [
        effectNoteLine(enStrings['gm.effectApply.notePrefix'], def.name),
        effectNoteLine(itStrings['gm.effectApply.notePrefix'], effectNameIt(def) ?? def.name),
    ];
    const line = effectNoteLine(language === 'it' ? itStrings['gm.effectApply.notePrefix'] : enStrings['gm.effectApply.notePrefix'], effectDisplayName(def, language));
    return { line, alternatives: renders.filter(render => render !== line) };
}

export interface EffectApplyHandlers {
    /** Gift con l'effetto al membro (uid); rifiuta se non si e' potuto scrivere */
    onPlayerEffect: (uid: string, payload: SessionEffectPayload) => Promise<unknown>;
    /** Riga in piu' nel commento della creatura (id della riga del tracker) e le sue rese in altre lingue; `false` = la riga non c'e' piu' */
    onMonsterNote: (id: string, line: string, alternatives?: string[]) => Promise<unknown>;
}

/**
 * Scrive l'effetto sul bersaglio scelto. Risponde `false` se la creatura non c'era piu' (niente scritto); un errore di scrittura arriva
 * a chi chiama, che lo mostra sulla riga del bersaglio.
 */
export async function applyEffectToTarget(
    handlers: EffectApplyHandlers,
    target: ApplyTarget,
    payload: SessionEffectPayload,
    noteLine: string,
    noteAlternatives: string[] = [],
): Promise<boolean> {
    if (target.kind === 'player') {
        await handlers.onPlayerEffect(target.id, payload);
        return true;
    }
    const written = noteAlternatives.length > 0
        ? await handlers.onMonsterNote(target.id, noteLine, noteAlternatives)
        : await handlers.onMonsterNote(target.id, noteLine);
    return written !== false;
}
