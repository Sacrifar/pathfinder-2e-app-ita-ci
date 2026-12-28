/**
 * Schegge Mentali (Mind Shards, talento di archetipo Mind Smith, liv. 6, 2 azioni).
 * Regole (Dark Archive Remastered, descrizione Foundry): cono di 15 ft, danno mentale `(ceil(@actor.level/2))d6`, TS base su Volontà contro
 * «the higher of your class DC or spell DC»; dopo l'uso l'arma mentale si riforma e non si riusa per 1 minuto.
 * La scheda dà dado, CD e forma; tiro salvezza, bersagli e attesa (promemoria, nessuno stato) si giocano al tavolo.
 */
import type { Character } from '../types/character';
import { evaluateFormula } from './formulaEvaluator';
import { getInvalidAncestryFeats } from './characterRecalculator';
import { getEffectiveFeats } from './featSlotUsage';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { getDragonetBreathDC } from './dragonetBreath';

/** Slug (dal nome) e `_id` Foundry del talento: i salvataggi possono avere l'uno o l'altro. */
const MIND_SHARDS_IDS = ['mind-shards', 'xaSlCFYUXlu5f0zw'];
/** Formula Foundry dei dadi di danno (livello 6 → 3d6, +1d6 ogni due livelli). */
const MIND_SHARDS_DICE_FORMULA = 'ceil(@actor.level/2)';
const MIND_SHARDS_CONE_FT = 15;

export interface MindShards {
    damage: { dice: string; type: 'mental' };
    save: { stat: 'will'; basic: true };
    /** CD: la più alta tra CD di classe e CD degli incantesimi (senza incantesimi, la sola CD di classe) */
    dc: number;
    lengthFt: number;
}

/** Il talento conta se è tra le voci attive (sotto il livello, non invalide, non inattive). */
export function hasMindShards(character: Character): boolean {
    // Senza la Dedica Mind Smith il talento non conta (come nella lista delle azioni); la voce resta in `feats`
    const invalid = new Set<unknown>([...getInvalidAncestryFeats(character), ...getUnmetDedicationFeats(character).map(u => u.feat)]);
    return getEffectiveFeats(character).some(f => MIND_SHARDS_IDS.includes(f.featId) && !invalid.has(f));
}

/** Le Schegge Mentali del personaggio, o null senza il talento attivo al livello corrente. */
export function getMindShards(character: Character): MindShards | null {
    if (!hasMindShards(character)) return null;
    const level = Math.max(1, character.level || 1);
    const evaluated = Number(evaluateFormula(MIND_SHARDS_DICE_FORMULA, { actor: { level } }));
    const n = Math.max(1, Number.isFinite(evaluated) ? Math.floor(evaluated) : Math.ceil(level / 2));
    return {
        damage: { dice: `${n}d6`, type: 'mental' },
        save: { stat: 'will', basic: true },
        dc: getDragonetBreathDC(character),
        lengthFt: MIND_SHARDS_CONE_FT,
    };
}
